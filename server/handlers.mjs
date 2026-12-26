// What each API route does. router.mjs says which method and path lead to which of these.
// A handler is called as handler(req, res, param). param is the last part of the path for
// routes like /api/repo/:name, exactly as it came in the URL.

import { config } from './config.mjs'
import { send, requireJson, readJsonBody, clientIp } from './http.mjs'
import { adminRefusal, adminEnabled } from './auth.mjs'
import { load, update } from './store.mjs'
import { InvalidContent, checkSections, goodSections, applyChanges } from './content.mjs'
import { repoInfo, githubSummary } from './github.mjs'
import { allRatings } from './ratings.mjs'
import {
  readMessage, takeTry, takeSave, saveMessage, listMessages, deleteMessage, emailMessage,
} from './messages.mjs'

const CONTENT_FILE = 'content.json'
const MESSAGE_BODY_LIMIT = 10_000
const REPO_NAME = /^[A-Za-z0-9._-]{1,100}$/
// browsers may keep an answer from GitHub or the coding sites for ten minutes
const OUTSIDE_CACHING = { 'Cache-Control': 'public, max-age=600' }

/* ---------- admin ---------- */

const sendRefusal = (res, refusal) => send(res, refusal.code, refusal.body, refusal.headers)

// Wraps a handler so it only runs for a request with the right admin token.
// The token is checked before the body is read.
export const adminOnly = (handler) => (req, res, param) => {
  const refusal = adminRefusal(req)
  return refusal ? sendRefusal(res, refusal) : handler(req, res, param)
}

// The admin page asks this to find out if its token is right. The answer always says ok and
// enabled, and when the address is locked it also has the words about waiting.
export function checkAdmin(req, res) {
  const refusal = adminRefusal(req)
  if (!refusal) return send(res, 200, { ok: true, enabled: adminEnabled })
  const lockedWords = refusal.code === 429 ? refusal.body : {}
  return send(res, refusal.code, { ok: false, enabled: adminEnabled, ...lockedWords }, refusal.headers)
}

/* ---------- health ---------- */

export const health = (req, res) => send(res, 200, { ok: true })

/* ---------- content ---------- */

const savedContent = async () => goodSections(await load(CONTENT_FILE, {}))

export async function getContent(req, res) {
  return send(res, 200, await savedContent())
}

export async function saveContent(req, res) {
  requireJson(req)
  const body = await readJsonBody(req)
  // What gets saved is the clean copy from the checks, not what was sent.
  let changes
  try {
    changes = checkSections(body)
  } catch (err) {
    if (!(err instanceof InvalidContent)) throw err
    return send(res, 400, { error: err.message })
  }
  let content
  try {
    content = await update(CONTENT_FILE, {}, (saved) => applyChanges(saved, changes))
  } catch (err) {
    console.error('Could not save content.json:', err.message)
    return send(res, 503, { error: 'Could not save: the server could not write to its disk' })
  }
  return send(res, 200, content)
}

/* ---------- GitHub ---------- */

// The repos /api/repo/:name may ask GitHub about. Any other name gets a 404 without a call,
// so nobody can use up my GitHub limit by asking for made-up names.
async function isKnownRepo(name) {
  const projects = (await savedContent()).projects || []
  const known = [...config.repos, ...projects.map((project) => project.repo)]
  return known.some((repo) => repo.toLowerCase() === name.toLowerCase())
}

export async function getRepo(req, res, name) {
  if (!REPO_NAME.test(name) || name === '.' || name === '..') return send(res, 400, { error: 'Bad repo name' })
  if (!(await isKnownRepo(name))) return send(res, 404, { error: 'That repo is not on this site' })
  try {
    return send(res, 200, await repoInfo(name), OUTSIDE_CACHING)
  } catch (err) {
    if (err.notFound) return send(res, 404, { error: 'GitHub has no repo with that name' })
    return send(res, 502, { error: 'GitHub did not answer' })
  }
}

export async function getGithubSummary(req, res) {
  try {
    return send(res, 200, await githubSummary(), OUTSIDE_CACHING)
  } catch {
    return send(res, 502, { error: 'GitHub did not answer' })
  }
}

/* ---------- ratings ---------- */

export async function getRatings(req, res) {
  const sites = await allRatings()
  // an empty list must not sit in the browser's cache
  return send(res, 200, sites, sites.length ? OUTSIDE_CACHING : {})
}

/* ---------- messages ---------- */

const sendTooMany = (res, seconds) => send(
  res, 429, { error: `Too many messages. Try again in ${seconds} seconds.` }, { 'Retry-After': String(seconds) },
)

export async function postMessage(req, res) {
  const address = clientIp(req)
  // every try counts here, valid or not
  const triesWait = takeTry(address)
  if (triesWait) return sendTooMany(res, triesWait)
  requireJson(req)
  const message = readMessage(await readJsonBody(req, MESSAGE_BODY_LIMIT))
  if (message.problem) return send(res, 400, { error: message.problem })
  // only a valid message counts for the saved limits
  const savedWait = takeSave(address)
  if (savedWait) return sendTooMany(res, savedWait)
  try {
    await saveMessage(message)
  } catch (err) {
    // the disk failed, but the email may still reach me, so I send it anyway
    console.error('Could not save a message:', err.message)
    emailMessage(message)
    return send(res, 503, { error: 'Could not save the message' })
  }
  emailMessage(message) // not awaited: the visitor does not wait for the email
  return send(res, 201, { ok: true })
}

export async function getMessages(req, res) {
  return send(res, 200, await listMessages())
}

export async function removeMessage(req, res, rawId) {
  let id
  try { id = decodeURIComponent(rawId) } catch { id = '' }
  let left
  try {
    left = await deleteMessage(id)
  } catch (err) {
    console.error('Could not delete a message:', err.message)
    return send(res, 503, { error: 'Could not delete: the server could not write to its disk' })
  }
  if (left === null) return send(res, 404, { error: 'No message with that id' })
  return send(res, 200, { ok: true, left })
}
