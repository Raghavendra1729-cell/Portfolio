import { useEffect, useState } from 'react'
import { isLook, isSeason, lookAfter, lookInfo, seasonNow, type Falling, type Look } from '../data'
import { visitSong } from '../lib/songs'
import { keep, saved } from '../lib/storage'

// 'auto' follows the calendar, 'none' is "Nothing falling" (the calendar's season without its particles)
export type LookChoice = Look | 'auto' | 'none'

// a saved value that is not a real choice (say, edited by hand) counts as 'auto'
const savedChoice = (): LookChoice => {
  const choice = saved('season')
  return isLook(choice) || choice === 'none' ? choice : 'auto'
}

/* What the visitor chose in "Look and sound": the look, and maybe another theme, click sound
   or song than the look's own. Each choice is saved in this browser. */
export function useSettings() {
  // An empty theme, pack or song means "use the look's own".
  const [choice, setChoice] = useState(savedChoice)
  const [themePick, setThemePick] = useState(() => saved('theme'))
  const [packPick, setPackPick] = useState(() => saved('pack'))
  const [songPick, setSongPick] = useState(() => saved('song'))
  // the song chosen for the visitor: the draw in lib/songs.ts, then whatever Next, Shuffle or the
  // end of a song moved on to. It is not saved, so it never overwrites a pick.
  const [visitorSong, setVisitorSong] = useState(visitSong)
  // a look the page moved to by itself at the end of the page. It is not saved, so the next visit
  // starts from the calendar or from the visitor's own choice again.
  const [passing, setPassing] = useState<Look | null>(null)

  // today is the calendar's season, look is the one on screen
  const today = seasonNow()
  const lookFor = (c: LookChoice): Look => (c === 'auto' || c === 'none' ? today : c)
  const look = passing ?? lookFor(choice)
  const nothingFalling = choice === 'none' && !passing
  const falling: Falling = nothingFalling || !isSeason(look) ? 'none' : look
  const own = lookInfo(look)

  // the key is still called season, so a choice saved before the two extra looks keeps working
  useEffect(() => keep('season', choice === 'auto' ? '' : choice), [choice])
  useEffect(() => keep('theme', themePick), [themePick])
  useEffect(() => keep('pack', packPick), [packPick])
  useEffect(() => keep('song', songPick), [songPick])

  const clearPicks = () => {
    setThemePick('')
    setPackPick('')
    setSongPick('')
  }
  // a song the visitor picked always wins (see `song` below), so this only changes what plays
  // when they have not picked one
  const bringSongOf = (next: Look) => {
    if (next !== look) setVisitorSong(lookInfo(next).songs[0])
  }
  // a new look also brings back its own theme, click sound and signature song
  const chooseLook = (next: LookChoice) => {
    setPassing(null)
    setChoice(next)
    clearPicks()
    bringSongOf(lookFor(next))
  }
  // the end of the page: on to the next look for now, without saving it and without touching the picks
  const passToNextLook = () => {
    const next = lookAfter(look)
    setPassing(next)
    bringSongOf(next)
  }

  return {
    choice,
    today,
    look,
    nextLook: lookAfter(look),
    falling,
    // what goes on <html data-season>: the look, or 'none' for "Nothing falling"
    onPage: nothingFalling ? 'none' : look,
    theme: themePick || own.theme,
    pack: packPick || own.pack,
    song: songPick || visitorSong,
    songPick,
    custom: Boolean(themePick || packPick || songPick),
    chooseLook,
    passToNextLook,
    clearPicks,
    setPackPick,
    setSongPick,
    setVisitorSong,
  }
}

export type Settings = ReturnType<typeof useSettings>
