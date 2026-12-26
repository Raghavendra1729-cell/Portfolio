// A small cache for answers from other sites (GitHub and the coding sites).

const MINUTE = 60_000
const MAX_CACHED = 300

// One entry per thing I ask for. An entry remembers the last good answer, when the last
// failure was, and the request that is running right now, if any.
const cache = new Map()

export function cached(key, minutes, make) {
  const now = Date.now()
  let entry = cache.get(key)
  if (entry?.pending) return entry.pending // someone is already asking for this, share the answer
  if (entry?.has && now - entry.at < minutes * MINUTE) return Promise.resolve(entry.value)
  // if it failed in the last minute, do not ask again yet. Without this, anyone could
  // burn GitHub's hourly limit by asking for repos that do not exist.
  if (entry && now - entry.failedAt < MINUTE) {
    if (entry.has) return Promise.resolve(entry.value)
    return Promise.reject(entry.error || new Error('that failed a moment ago'))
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
    if (entry.has) return entry.value // the other site is down or limited: serve the old copy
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
