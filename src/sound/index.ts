// Click sounds and the generated songs are made in the browser. The recorded songs are files in
// public/music, and one is only fetched when the music actually starts.
// There are two separate switches: sound effects (hover, click, flip) and music.
import { isRecorded } from './catalog'
import { clickPack } from './clicks'
import { ensureRig, getRig, rampMusicTo } from './engine'
import { startGenerated, stopGenerated } from './generated'
import {
  fadeOutRecorded,
  hushRecorded,
  pauseRecorded,
  playRecorded,
  resumeRecorded,
  setRecordedHandlers,
  stopRecorded,
  tryRecorded,
} from './recorded'

export { PACKS, SONGS, songById, songName } from './catalog'

const MUSIC_LEVEL = 0.85
const MUSIC_IN_SECONDS = 1
const MUSIC_OUT_SECONDS = 0.3
// a little longer than the fade out, so the song is silent before it is stopped
const STOP_AFTER_MS = 350
// how long to wait for the audio clock to start before calling it blocked
const WAKE_WAIT_MS = 1000

// how a first start went. 'blocked': the browser wants a tap first. 'stale': a newer call took over.
export type Started = 'on' | 'blocked' | 'failed' | 'stale'

let fx = false
let music = false
let pack = 'pop'
let song = 'late'
let onStop = () => {}
let onSong: (id: string) => void = () => {}
let attempt = 0 // counts starts and stops, so an older start knows it was overtaken
let asleep = false // the tab is hidden and the music is held

function halt() {
  stopGenerated()
  stopRecorded()
}

function startMusic() {
  if (!getRig()) return
  fadeOutRecorded()
  stopGenerated()
  if (isRecorded(song)) playRecorded(song)
  else startGenerated(song)
}

// the browser only lets audio start inside a click or key press, so every caller below runs from one
function unlock() {
  ensureRig()
    .ctx.resume()
    .catch(() => {})
}

// Asks the audio clock to run and says whether it did. A blocked resume() never settles, so the
// answer is given after a short wait.
async function wakeClock() {
  const { ctx } = ensureRig()
  const resumed = ctx.resume().catch(() => {})
  await Promise.race([resumed, new Promise((done) => window.setTimeout(done, WAKE_WAIT_MS))])
  return ctx.state === 'running'
}

setRecordedHandlers({
  movedOn: (next) => {
    song = next
    onSong(next)
  },
  // a recorded song that cannot play (missing file, blocked by the browser) turns the music state off
  failed: () => {
    music = false
    halt()
    onStop()
  },
})

export const sound = {
  get fx() {
    return fx
  },
  get music() {
    return music
  },
  // hover, click and flip sounds
  setFx(on: boolean) {
    if (on) unlock()
    fx = on
  },
  // The first start of a visit, with a soft fade in. It calls play() and resume() before it first
  // waits, so when it runs from a tap the browser counts them as part of the tap.
  async start(fadeSeconds: number): Promise<Started> {
    const mine = ++attempt
    unlock()
    halt()
    asleep = false
    music = true
    rampMusicTo(MUSIC_LEVEL, fadeSeconds)
    let playing = Promise.resolve(true)
    if (isRecorded(song)) playing = tryRecorded(song, fadeSeconds)
    else startGenerated(song)
    const allowed = (await playing) && (await wakeClock())
    if (mine !== attempt) return 'stale'
    if (!music) return 'failed'
    if (allowed) return 'on'
    music = false
    halt()
    return 'blocked'
  },
  // a hidden tab goes quiet, and carries on when it is shown again
  sleep() {
    if (!music || asleep) return
    asleep = true
    pauseRecorded()
    getRig()?.ctx.suspend()
  },
  wake() {
    if (!asleep) return
    asleep = false
    if (!music) return
    unlock()
    resumeRecorded()
  },
  playMusic() {
    unlock()
    music = true
    rampMusicTo(MUSIC_LEVEL, MUSIC_IN_SECONDS)
    startMusic()
  },
  stopMusic() {
    attempt++
    asleep = false
    music = false
    if (!getRig()) return
    rampMusicTo(0, MUSIC_OUT_SECONDS)
    hushRecorded()
    window.setTimeout(() => {
      if (!music) halt()
    }, STOP_AFTER_MS)
  },
  // App passes a function here so the player label can go back to "Music is off" if a song fails
  onMusicStop(fn: () => void) {
    onStop = fn
    return () => {
      onStop = () => {}
    }
  },
  // App says which song follows a recorded one, and hears when the music moved on by itself
  setFollow(follow: (id: string) => string) {
    setRecordedHandlers({ follow })
  },
  onSongChange(fn: (id: string) => void) {
    onSong = fn
    return () => {
      onSong = () => {}
    }
  },
  setPack(id: string) {
    pack = id
  },
  setSong(id: string) {
    if (id === song) return
    song = id
    if (music) startMusic()
  },
  hover() {
    if (fx) clickPack(pack).hover()
  },
  click() {
    if (fx) clickPack(pack).click()
  },
  flip() {
    if (fx) clickPack(pack).flip()
  },
}
