// The admin token check, and the lock for an address that keeps sending wrong tokens.

import { timingSafeEqual, createHash } from 'node:crypto'
import { config } from './config.mjs'
import { clientIp } from './http.mjs'

const MAX_WRONG_TOKENS = 10
const MAX_ADDRESSES = 10_000

// Without ADMIN_TOKEN the admin routes are switched off.
export const adminEnabled = Boolean(config.adminToken)

// Both sides are hashed first so they always have the same length for timingSafeEqual.
const digest = (text) => createHash('sha256').update(text).digest()

const authorization = (req) => String(req.headers.authorization || '')
// The token must come as "Authorization: Bearer <token>". A bare token is not accepted.
const bearerToken = (req) => /^Bearer\s+(\S.*)$/i.exec(authorization(req))?.[1] ?? null
// no token at all is not a guess, so I only count a header that was sent and is not empty
const sentSomeToken = (req) => authorization(req).replace(/^Bearer\s*/i, '').trim() !== ''

function hasRightToken(req) {
  const given = bearerToken(req)
  if (!adminEnabled || given === null) return false
  return timingSafeEqual(digest(given), digest(config.adminToken))
}

// Wrong admin tokens per address. Without a limit anyone could keep guessing the token.
// After MAX_WRONG_TOKENS wrong tokens inside the window, the address is locked for one
// window, and while it is locked even the right token gets 429, so guessing cannot go on.
// Other addresses are not affected.
const wrongTokens = new Map() // address -> { times: [when each wrong token came], until: locked until }

const DENIED = { code: 401, body: { error: 'Wrong or missing admin token' } }

function locked(until, now) {
  const seconds = Math.ceil((until - now) / 1000)
  return {
    code: 429,
    body: { error: `Too many wrong tokens. Try again in ${Math.ceil(seconds / 60)} minute(s).` },
    headers: { 'Retry-After': String(seconds) },
  }
}

function countWrongToken(address, entry, now) {
  const times = (entry?.times || []).filter((time) => now - time < config.adminLockMs)
  times.push(now)
  // never let the map grow without end: drop the oldest address when it is full
  if (!entry && wrongTokens.size >= MAX_ADDRESSES) wrongTokens.delete(wrongTokens.keys().next().value)
  const lockNow = times.length >= MAX_WRONG_TOKENS
  wrongTokens.set(address, lockNow ? { times: [], until: now + config.adminLockMs } : { times, until: 0 })
}

// Gives back null when the request may use an admin route, or the answer to send instead
// as { code, body, headers }.
export function adminRefusal(req) {
  if (!adminEnabled) return DENIED
  const address = clientIp(req)
  const now = Date.now()
  const entry = wrongTokens.get(address)
  if (entry && entry.until > now) return locked(entry.until, now)
  if (hasRightToken(req)) {
    wrongTokens.delete(address) // a right token clears the earlier typos
    return null
  }
  if (sentSomeToken(req)) countWrongToken(address, entry, now)
  return DENIED
}

// Forgets addresses whose lock is over and whose wrong tokens are older than the window.
// Without this the map would keep one entry for every address that ever mistyped a token.
export function forgetOldWrongTokens(now = Date.now()) {
  for (const [address, entry] of wrongTokens) {
    const stillCounts = entry.times.some((time) => now - time < config.adminLockMs)
    if (entry.until <= now && !stillCounts) wrongTokens.delete(address)
  }
}
