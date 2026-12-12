// GitHub, with a cache so visitors never use up the hourly limit.

import { config } from './config.mjs'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const MAX_CACHED = 300
const GITHUB_TIMEOUT_MS = 8000

// One entry per thing I ask GitHub for. An entry remembers the last good answer, when the
// last failure was, and the request that is running right now, if any.
const cache = new Map()

function cached(key, minutes, make) {
  const now = Date.now()
  let entry = cache.get(key)
  if (entry?.pending) return entry.pending // someone is already asking GitHub for this, share the answer
  if (entry?.has && now - entry.at < minutes * MINUTE) return Promise.resolve(entry.value)
  // if GitHub failed in the last minute, do not ask again yet. Without this, anyone could
  // burn the hourly limit by asking for repos that do not exist.
  if (entry && now - entry.failedAt < MINUTE) {
    if (entry.has) return Promise.resolve(entry.value)
    return Promise.reject(entry.error || new Error('github failed a moment ago'))
  }
  if (!entry) {
    if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value) // never let the cache grow without end
    entry = { has: false, value: null, at: 0, failedAt: 0, pending: null }
    cache.set(key, entry)
  }
  entry.pending = make().then((value) => {
    Object.assign(entry, { has: true, value, at: Date.now(), failedAt: 0, error: null })
    return value
  }, (err) => {
    entry.failedAt = Date.now()
    entry.error = err
    if (entry.has) return entry.value // GitHub is down or limited: serve the old copy
    throw err
  }).finally(() => { entry.pending = null })
  return entry.pending
}

// Forgets failures older than a minute that have no good answer to fall back on.
// Without this, every made-up name that got as far as GitHub would stay in the cache.
export function forgetOldFailures(now = Date.now()) {
  for (const [key, entry] of cache) {
    if (!entry.has && !entry.pending && now - entry.failedAt > MINUTE) cache.delete(key)
  }
}

// Every call to GitHub in the last hour. When there are GITHUB_CAP of them, I stop asking
// until the hour moves on, and visitors get the cached copy or a 502.
let callTimes = []
function spendCalls(howMany) {
  const now = Date.now()
  callTimes = callTimes.filter((time) => now - time < HOUR)
  if (callTimes.length + howMany > config.githubCallsPerHour) throw new Error('my hourly budget for GitHub is used up')
  for (let i = 0; i < howMany; i++) callTimes.push(now)
}

async function askGithub(url) {
  const answer = await fetch(config.githubApi + url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'portfolio-server',
      ...(config.githubToken ? { Authorization: `Bearer ${config.githubToken}` } : {}),
    },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS), // do not hang a visitor's request if GitHub is slow
  })
  if (!answer.ok) throw Object.assign(new Error('github ' + answer.status), { notFound: answer.status === 404 })
  return answer.json()
}

const firstLine = (text) => String(text || '').split('\n')[0]

// A repo's details and latest commits, for the back of a project card. Kept for 30 minutes.
// A repo GitHub does not have fails with an error that has notFound set.
export const repoInfo = (name) => cached('repo:' + name.toLowerCase(), 30, async () => {
  spendCalls(2)
  const repoUrl = `/repos/${config.githubUser}/${name}`
  const [repo, commits] = await Promise.all([askGithub(repoUrl), askGithub(`${repoUrl}/commits?per_page=15`)])
  return {
    name: repo.name,
    url: repo.html_url,
    language: repo.language,
    stars: repo.stargazers_count,
    pushed: repo.pushed_at,
    commits: commits.map((c) => ({
      message: firstLine(c.commit?.message),
      date: c.commit?.author?.date || null,
      url: c.html_url,
    })),
  }
})

// The public repo count and my merged pull requests in other people's repos. Kept for an hour.
export const githubSummary = () => cached('summary', 60, async () => {
  spendCalls(2)
  const user = config.githubUser
  const [profile, merged] = await Promise.all([
    askGithub(`/users/${user}`),
    askGithub(`/search/issues?q=author:${user}+type:pr+is:merged+-user:${user}&per_page=30`),
  ])
  return {
    repos: profile.public_repos,
    prs: merged.items.map((pr) => ({
      title: pr.title,
      repo: String(pr.repository_url || '').split('repos/')[1],
      date: String(pr.closed_at || '').slice(0, 10),
      url: pr.html_url,
    })),
  }
})
