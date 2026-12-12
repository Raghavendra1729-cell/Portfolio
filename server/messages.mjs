// Messages from the bottle: what a message must look like, the limits per minute, saving,
// listing and deleting them, and the optional email.

import { createHash, randomUUID } from 'node:crypto'
import { config } from './config.mjs'
import { isObject } from './util.mjs'
import { load, update } from './store.mjs'

const FILE = 'messages.json'
const MAX_TEXT = 2000
const MAX_FROM = 200
const MAX_KEPT = 500
const MINUTE = 60_000
const TRIES_A_MINUTE = 10
const SAVED_A_MINUTE = 5
const SAVED_A_MINUTE_EVERYONE = 30
const EMAIL_TIMEOUT_MS = 8000

/* ---------- what a message must look like ---------- */

// Cuts text to max UTF-16 units without leaving half of an emoji at the end.
export function cut(text, max) {
  const out = text.toWellFormed().slice(0, max)
  return /[\uD800-\uDBFF]$/.test(out) ? out.slice(0, -1) : out
}

// Checks the body of a POST. Gives back { text, from } ready to save, or { problem } with
// the words for the 400 answer.
export function readMessage(body) {
  if (typeof body.text !== 'string') return { problem: 'text must be a string' }
  const hasFrom = body.from !== undefined && body.from !== null
  if (hasFrom && typeof body.from !== 'string') return { problem: 'from must be a string' }
  const text = cut(body.text.trim(), MAX_TEXT)
  const from = cut(String(body.from ?? '').trim(), MAX_FROM)
  if (text.length < 2) return { problem: 'The message is empty' }
  return { text, from }
}

/* ---------- limits per minute ---------- */
// One address may try 10 times a minute and get 5 messages saved a minute. All addresses
// together get 30 saved a minute. Only a valid message counts for the shared 30, so someone
// sending junk cannot block everyone else.

// How many seconds are left until a list of times is under max again, or 0 if it is now.
// The times must already be the ones from the last minute, oldest first.
export function secondsUntilFree(times, max, now) {
  return times.length >= max ? Math.max(1, Math.ceil((times[0] + MINUTE - now) / 1000)) : 0
}

const recent = new Map() // key -> [when each counted request came]

function waitFor(key, max) {
  const now = Date.now()
  const times = (recent.get(key) || []).filter((time) => now - time < MINUTE)
  recent.set(key, times)
  return secondsUntilFree(times, max, now)
}
// a blocked request is never counted, so the list for one key never gets longer than its max
const count = (key) => recent.get(key).push(Date.now())

// Counts one try from this address, valid or not. Gives back 0 when the try may go on, or
// the seconds to wait when the address has used up its tries.
export function takeTry(address) {
  const key = 'try:ip:' + address
  const wait = waitFor(key, TRIES_A_MINUTE)
  if (!wait) count(key)
  return wait
}

// The same for a valid message that is about to be saved. It counts for the address and
// for everyone together.
export function takeSave(address) {
  const key = 'ip:' + address
  const wait = waitFor(key, SAVED_A_MINUTE) || waitFor('everyone', SAVED_A_MINUTE_EVERYONE)
  if (wait) return wait
  count(key)
  count('everyone')
  return 0
}

// Forgets addresses that have been quiet for a minute.
// Without this the map would keep one entry for every visitor forever.
export function forgetQuietAddresses(now = Date.now()) {
  for (const [key, times] of recent) if (!times.some((time) => now - time < MINUTE)) recent.delete(key)
}

/* ---------- saving, listing and deleting ---------- */

// Every message gets an id so the admin page can delete it. Messages saved before ids existed
// get one made from their place in the list and their words. It is the same on every read,
// and the next POST or DELETE writes it to disk, so it stays the same after that too.
const oldId = (message, place) => {
  const words = `${place}\n${message.at}\n${message.from}\n${message.text}`
  return 'old-' + createHash('sha256').update(words).digest('hex').slice(0, 16)
}
export function withIds(all) {
  return all.filter(isObject).map((message, place) => {
    if (typeof message.id === 'string' && message.id) return message
    return { ...message, id: oldId(message, place) }
  })
}

// Only the newest 500 messages are kept.
export function saveMessage({ text, from }) {
  const message = { id: randomUUID(), text, from, at: new Date().toISOString() }
  return update(FILE, [], (all) => [...withIds(all), message].slice(-MAX_KEPT))
}

// Newest first.
export const listMessages = async () => withIds(await load(FILE, [])).reverse()

class NoSuchMessage extends Error {}

// Gives back how many messages are left, or null when no message has that id.
// It fails only when the disk cannot be written.
export async function deleteMessage(id) {
  try {
    const left = await update(FILE, [], (all) => {
      const list = withIds(all)
      const place = list.findIndex((message) => message.id === id)
      // throwing here stops update(), so nothing is written for an unknown id
      if (!id || place === -1) throw new NoSuchMessage()
      list.splice(place, 1)
      return list
    })
    return left.length
  } catch (err) {
    if (err instanceof NoSuchMessage) return null
    throw err
  }
}

/* ---------- email ---------- */

// Emails a new message to me. Usually the message is already saved by the time this runs, so
// if the email fails I can still read it on the admin page. It never throws.
export async function emailMessage({ text, from }) {
  if (!config.resendApiKey || !config.notifyEmail) return
  try {
    const answer = await fetch(config.resendApi + '/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: config.notifyFrom,
        to: [config.notifyEmail],
        subject: 'New message from your portfolio',
        text: `${text}\n\nFrom: ${from || 'no name given'}`,
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    })
    if (!answer.ok) console.error('Email was not sent, resend answered', answer.status)
  } catch (err) {
    console.error('Email was not sent:', err.message)
  }
}
