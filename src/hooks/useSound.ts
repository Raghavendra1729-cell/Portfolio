import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { lookInfo } from '../data'
import { after, draw, order } from '../lib/songs'
import { keep, saved } from '../lib/storage'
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

// a hidden tab goes quiet, and the music carries on when it is shown again
function useQuietWhenHidden() {
  useEffect(() => {
    const change = () => (document.hidden ? sound.sleep() : sound.wake())
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }, [])
}

const FIRST_FADE_SECONDS = 1.5
// what a browser may count as the visitor's first real action. Scrolling is not one.
const TAP_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'] as const
const CONTROLS = 'a,button,input,textarea,select,[role=button]'

// Says whether this event should start the sound. On a button or link, pointerup, touchend, Enter
// and Space are skipped: a click follows them, and the button's own handler has to go first.
function isFirstTap(e: Event) {
  if (navigator.userActivation && !navigator.userActivation.isActive) return false
  const onControl = Boolean((e.target as Element).closest?.(CONTROLS))
  if (e instanceof KeyboardEvent) return e.key !== 'Escape' && !(onControl && (e.key === 'Enter' || e.key === ' '))
  return e.type === 'click' || !onControl
}

/* Sound is on unless the visitor turned it off (pf2-sound). It is tried as soon as the page loads.
   Browsers usually refuse until the first tap, click or key press, so until then the page is
   "waiting" and the first one starts it. */
function useAutoStart(onStarted: () => void) {
  const [waiting, setWaiting] = useState(() => saved('sound') !== 'off')
  // the same answer as `waiting`, but readable in the middle of an event
  const stillWaiting = useRef(waiting)
  // a tap is already starting the sound, so the same tap must not start it a second time
  const starting = useRef(false)

  const stopWaiting = () => {
    stillWaiting.current = false
    setWaiting(false)
  }
  const begin = async (fromTap: boolean) => {
    if (fromTap) starting.current = true
    const result = await sound.start(FIRST_FADE_SECONDS)
    if (result === 'stale') return
    starting.current = false
    if (result === 'blocked') return
    stopWaiting()
    if (result === 'on') onStarted()
  }

  const tryAtLoad = useEffectEvent(() => {
    if (stillWaiting.current) begin(false)
  })
  useEffect(() => tryAtLoad(), [])

  // Listening on window means a button's own handler has already run when this one does
  const tap = useEffectEvent((e: Event) => {
    if (stillWaiting.current && !starting.current && isFirstTap(e)) begin(true)
  })
  useEffect(() => {
    if (!waiting) return
    const listen = (e: Event) => tap(e)
    TAP_EVENTS.forEach((type) => window.addEventListener(type, listen))
    return () => TAP_EVENTS.forEach((type) => window.removeEventListener(type, listen))
  }, [waiting])

  // isWaiting is for click handlers, `waiting` is for what is on screen
  return { waiting, isWaiting: () => stillWaiting.current, begin: () => begin(true), stopWaiting }
}

/* The two sound switches, sound effects (hover, click, flip) and music, kept in step with
   sound/index.ts, plus everything the buttons do with them. Every button action here runs inside a
   click, which is what the browser needs before audio can start. */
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

  const autoStart = useAutoStart(() => {
    sound.setFx(true)
    setFx(true)
    setMusic(true)
    if (document.hidden) sound.sleep()
  })
  useQuietWhenHidden()

  const allOn = () => {
    keep('sound', '')
    if (autoStart.isWaiting()) return autoStart.begin()
    sound.setFx(true)
    sound.playMusic()
    setFx(true)
    setMusic(true)
  }
  const allOff = () => {
    // the only thing that is remembered: the visitor turned the sound off
    keep('sound', 'off')
    autoStart.stopWaiting()
    sound.setFx(false)
    sound.stopMusic()
    setFx(false)
    setMusic(false)
  }
  // The nav button is the main switch: it turns everything on or everything off.
  const toggleSound = () => (soundOn ? allOff() : allOn())

  // setSong already switches a playing song over, so playMusic is only needed when the music is off
  const playSong = (id: string) => {
    keep('sound', '')
    sound.setSong(id)
    if (autoStart.isWaiting()) return autoStart.begin()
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
    keep('sound', '')
    setPackPick(id)
    sound.setPack(id)
    sound.setFx(true)
    setFx(true)
  }
  const pickSong = (id: string) => {
    setSongPick(id)
    playSong(id)
  }

  return { soundOn, waiting: autoStart.waiting, music, toggleSound, toggleMusic, nextSong, shuffle, pickPack, pickSong }
}
