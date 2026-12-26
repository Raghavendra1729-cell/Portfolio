/* Recorded songs. `loop` on an AAC file leaves a small gap, so instead, about two seconds before a
   song ends, the next one starts on a second Audio element and the two crossfade. App decides what
   comes next (the next song in the season, or the same song again if the visitor picked it). */
import { isRecorded, songById } from './catalog'

const XFADE = 2.2
const QUICK_FADE = 0.3 // a song that is switched away or paused fades out this fast
const FADE_IN = 0.4
const FADE_STEP_MS = 40
const BASE_VOLUME = 0.45
// the hand-over starts a little before the crossfade length, so the old song never runs out first
const HAND_OVER_MARGIN = 0.3

type Handlers = {
  follow: (id: string) => string // which song comes after this one
  movedOn: (id: string) => void // the music went on to the next song by itself
  failed: () => void // the song could not play
}
const handlers: Handlers = { follow: (id) => id, movedOn: () => {}, failed: () => {} }
export const setRecordedHandlers = (given: Partial<Handlers>) => Object.assign(handlers, given)

const fades = new Map<HTMLAudioElement, number>()
let player: HTMLAudioElement | null = null
let fading: HTMLAudioElement[] = [] // old songs on their way out

const volumeOf = (id: string) => Math.min(1, BASE_VOLUME * (songById(id)?.gain ?? 1))

// volume ramps in small steps on a timer. HTMLAudioElement has no ramp of its own.
function fade(p: HTMLAudioElement, to: number, secs: number, done?: () => void) {
  clearInterval(fades.get(p))
  const from = p.volume
  const t0 = performance.now()
  const id = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (secs * 1000))
    p.volume = Math.max(0, Math.min(1, from + (to - from) * k))
    if (k < 1) return
    clearInterval(id)
    fades.delete(p)
    done?.()
  }, FADE_STEP_MS)
  fades.set(p, id)
}

// stops an element for good, so it does not keep downloading or play on its own later
function drop(p: HTMLAudioElement) {
  clearInterval(fades.get(p))
  fades.delete(p)
  p.pause()
  p.removeAttribute('src')
  p.load()
  fading = fading.filter((x) => x !== p)
}

const fadeAway = (p: HTMLAudioElement, secs: number) => {
  fading.push(p)
  fade(p, 0, secs, () => drop(p))
}

// Resolves to false when the browser refused to play because nobody has tapped the page yet.
// Any other failure goes to handlers.failed.
function playFile(id: string, fadeIn: number): Promise<boolean> {
  const file = songById(id)?.file
  if (!file) return Promise.resolve(true)
  const p = new Audio(file)
  player = p
  p.volume = fadeIn ? 0 : volumeOf(id)
  let handed = false
  // near the end, hand over to the next song. 'ended' is the fallback if the length was unknown.
  const handOver = () => {
    if (handed || player !== p) return
    handed = true
    const next = handlers.follow(id)
    if (!isRecorded(next)) return
    fadeAway(p, XFADE)
    playOrFail(next, XFADE)
    handlers.movedOn(next)
  }
  // a recorded song that cannot play (missing file, blocked by the browser) turns the music state off
  const failed = () => {
    if (player === p) handlers.failed()
  }
  p.addEventListener('timeupdate', () => {
    if (p.duration && p.duration - p.currentTime < XFADE + HAND_OVER_MARGIN) handOver()
  })
  p.addEventListener('ended', handOver)
  p.addEventListener('error', failed)
  const started = p.play().then(
    () => true,
    (e: Error) => {
      if (e?.name === 'NotAllowedError') return false
      if (e?.name !== 'AbortError') failed()
      return true
    },
  )
  if (fadeIn) fade(p, volumeOf(id), fadeIn)
  return started
}

// for plays that follow a tap, where a refusal is a failure like any other
function playOrFail(id: string, fadeIn: number) {
  const playing = playFile(id, fadeIn)
  const p = player
  playing.then((allowed) => {
    if (!allowed && player === p) handlers.failed()
  })
}

export const playRecorded = (id: string) => playOrFail(id, FADE_IN)
// the first start of a visit: the caller hears whether the browser allowed it
export const tryRecorded = (id: string, fadeIn: number) => playFile(id, fadeIn)

// for a hidden tab: everything stops where it is, and the current song can carry on later
export function pauseRecorded() {
  fading.forEach(drop)
  player?.pause()
}
export function resumeRecorded() {
  player?.play().catch(() => {})
}

// a recorded song that is playing fades out quickly instead of being cut, so there is no click
export function fadeOutRecorded() {
  const old = [player, ...fading].filter((p): p is HTMLAudioElement => Boolean(p))
  player = null
  fading = []
  old.forEach((p) => fadeAway(p, QUICK_FADE))
}

// turns the volume down without letting go of the elements. Pause uses it, then stops them.
export function hushRecorded() {
  if (player) fade(player, 0, QUICK_FADE)
  fading.forEach((p) => fade(p, 0, QUICK_FADE))
}

export function stopRecorded() {
  if (player) drop(player)
  fading.forEach(drop)
  fading = []
  player = null
}
