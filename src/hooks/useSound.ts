import { useEffect, useEffectEvent, useState } from 'react'
import { lookInfo } from '../data'
import { after, draw, order } from '../lib/songs'
import { keep } from '../lib/storage'
import { sound } from '../sound'
import type { Settings } from './useSettings'

// hover and click sounds for every link and button on the page
function usePageSounds() {
  useEffect(() => {
    let last: Element | null = null
    const over = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest?.('a,button,[data-sfx]') ?? null
      if (target && target !== last) sound.hover()
      last = target
    }
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.('a,button')) sound.click()
    }
    document.addEventListener('pointerover', over)
    document.addEventListener('click', click)
    return () => {
      document.removeEventListener('pointerover', over)
      document.removeEventListener('click', click)
    }
  }, [])
}

/* The two sound switches, sound effects (hover, click, flip) and music, kept in step with
   sound/index.ts, plus everything the buttons do with them. Every action here runs inside a click,
   which is what the browser needs before audio can start. */
export function useSound(settings: Settings) {
  const { look, pack, song, songPick, setPackPick, setSongPick, setVisitorSong } = settings
  const [fx, setFx] = useState(false)
  const [music, setMusic] = useState(false)
  const soundOn = fx || music

  // when a recorded song ends, the music moves on to the next of the look's songs. A song the
  // visitor picked plays again instead.
  const follow = useEffectEvent((id: string) => (songPick ? id : after(lookInfo(look).songs, id)))
  useEffect(() => {
    sound.setFollow((id) => follow(id))
    return sound.onSongChange(setVisitorSong)
  }, [setVisitorSong])
  useEffect(() => sound.setPack(pack), [pack])
  useEffect(() => sound.setSong(song), [song])
  // a recorded song that fails to play switches the player back to "Music is off"
  useEffect(() => sound.onMusicStop(() => setMusic(false)), [])
  usePageSounds()

  const allOn = () => {
    sound.setFx(true)
    sound.playMusic()
    setFx(true)
    setMusic(true)
  }
  const allOff = () => {
    sound.setFx(false)
    sound.stopMusic()
    setFx(false)
    setMusic(false)
  }
  // The nav button is the main switch: it turns everything on or everything off.
  const toggleSound = () => (soundOn ? allOff() : allOn())

  // setSong already switches a playing song over, so playMusic is only needed when the music is off
  const playSong = (id: string) => {
    sound.setSong(id)
    if (!sound.music) sound.playMusic()
    setMusic(true)
  }
  // Pause only stops the music. Click sounds stay as they were.
  const toggleMusic = () => {
    if (!music) return playSong(song)
    sound.stopMusic()
    setMusic(false)
  }
  // Next walks the look's songs, then the rest. If the visitor had picked a song, Next changes
  // that pick. Otherwise it only changes this visit's song.
  const nextSong = () => {
    const id = after(order(look), song)
    if (songPick) setSongPick(id)
    else setVisitorSong(id)
    playSong(id)
  }
  // Shuffle draws again from the look's songs and drops any pick
  const shuffle = () => {
    const id = draw(look, song)
    keep('drawn', id)
    setSongPick('')
    setVisitorSong(id)
    playSong(id)
  }
  // picking a click sound turns the effects on and plays one click as a preview
  // (the page-wide click listener plays it, right after this runs). Music is left alone.
  const pickPack = (id: string) => {
    setPackPick(id)
    sound.setPack(id)
    sound.setFx(true)
    setFx(true)
  }
  const pickSong = (id: string) => {
    setSongPick(id)
    playSong(id)
  }

  return { soundOn, music, toggleSound, toggleMusic, nextSong, shuffle, pickPack, pickSong }
}
