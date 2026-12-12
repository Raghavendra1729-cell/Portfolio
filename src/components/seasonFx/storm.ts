// About one visit in twelve gets a storm a few seconds after load: about twice the particles for
// 20 seconds, and in the monsoon one soft brightening of the cover. It is decided once per page load,
// and never when the page starts with "Nothing falling". ?storm in the address forces it, for testing.
// These are module variables on purpose, so React's Strict Mode running the effect twice cannot
// start a second storm.
import { calm } from '../../lib/motion'

const CHANCE = 1 / 12
const STARTS_AFTER_MS = 3000
// seconds into the storm: it builds up, holds, and dies down
const BUILD_UNTIL = 3
const HOLD_UNTIL = 16
const OVER_AT = 20
const FLASH = { at: 7, seconds: 0.25, alpha: 0.16 }

const forced = new URLSearchParams(location.search).has('storm')
let storming = !calm && (Math.random() < CHANCE || forced)
let stormFrom = -1

// a page that starts with "Nothing falling" gets no storm later either
export function callOffStorm() {
  if (stormFrom < 0) storming = false
}

// the rare storm, once per page load
export function scheduleStorm() {
  if (storming && stormFrom < 0) stormFrom = performance.now() + STARTS_AFTER_MS
}

// how strong the storm is right now, 0 (none) to 1 (full)
export function stormStrength(now: number) {
  if (stormFrom < 0) return 0
  const s = (now - stormFrom) / 1000
  if (s < 0) return 0
  if (s < BUILD_UNTIL) return s / BUILD_UNTIL
  if (s < HOLD_UNTIL) return 1
  if (s < OVER_AT) return (OVER_AT - s) / (OVER_AT - HOLD_UNTIL)
  return 0
}

// monsoon storm: one slow, soft brightening of the whole cover, never a strobe.
// It gives back how white the cover is right now, 0 for not at all.
export function stormFlash(now: number) {
  if (stormFrom <= 0) return 0
  const s = (now - stormFrom) / 1000 - FLASH.at
  if (s < 0 || s >= FLASH.seconds) return 0
  return FLASH.alpha * Math.sin((Math.PI * s) / FLASH.seconds)
}
