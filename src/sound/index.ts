// Click sounds and the generated songs are made in the browser. The recorded songs are files in
// public/music, and one is only fetched when the music actually starts.
// There are two separate switches: sound effects (hover, click, flip) and music.
import { isRecorded } from './catalog'
import { clickPack } from './clicks'
import { ensureRig, getRig, rampMusicTo } from './engine'
import { startGenerated, stopGenerated } from './generated'
import { fadeOutRecorded, hushRecorded, playRecorded, setRecordedHandlers, stopRecorded } from './recorded'

export { PACKS, SONGS, songById, songName } from './catalog'

const MUSIC_LEVEL = 0.85
const MUSIC_IN_SECONDS = 1
const MUSIC_OUT_SECONDS = 0.3
// a little longer than the fade out, so the song is silent before it is stopped
const STOP_AFTER_MS = 350

let fx = false
let music = false
let pack = 'pop'
let song = 'late'
let onStop = () => {}
let onSong: (id: string) => void = () => {}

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
  ensureRig().ctx.resume()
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
  playMusic() {
    unlock()
    music = true
    rampMusicTo(MUSIC_LEVEL, MUSIC_IN_SECONDS)
    startMusic()
  },
  stopMusic() {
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
