import { useEffect, useState } from 'react'
import { choiceOf, DEFAULT_LOOK, isLook, lookAfter, lookInfo, type Falling, type Look, type LookChoice } from '../data'
import { visitLook } from '../lib/season'
import { visitSong } from '../lib/songs'
import { keep, saved } from '../lib/storage'

/* What the visitor chose in "Look and sound": the look, and maybe another theme, click sound
   or song than the look's own. Each choice is saved in this browser. */
export function useSettings() {
  // An empty theme, pack or song means "use the look's own".
  const [choice, setChoice] = useState(() => choiceOf(saved('season')))
  const [themePick, setThemePick] = useState(() => saved('theme'))
  const [packPick, setPackPick] = useState(() => saved('pack'))
  const [songPick, setSongPick] = useState(() => saved('song'))
  // the song chosen for the visitor: the draw in lib/songs.ts, then whatever Next, Shuffle or the
  // end of a song moved on to. It is not saved, so it never overwrites a pick.
  const [visitorSong, setVisitorSong] = useState(visitSong)
  // the look shown while the choice is 'random' or 'none', which do not name one
  const [drawn, setDrawn] = useState(visitLook)

  const look = isLook(choice) ? choice : drawn
  const nothingFalling = choice === 'none'
  const falling: Falling = nothingFalling ? 'none' : look
  const own = lookInfo(look)

  // the key is still called season, so a choice saved earlier keeps working. Saving nothing
  // already means the default look.
  useEffect(() => keep('season', choice === DEFAULT_LOOK ? '' : choice), [choice])
  // remembered so that the next draw of "Surprise me" is a different one
  useEffect(() => keep('look', look), [look])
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
  // a new look also brings back its own theme, click sound and signature song. 'random' and 'none'
  // keep the look that is on screen.
  const chooseLook = (next: LookChoice) => {
    if (!isLook(next)) setDrawn(look)
    setChoice(next)
    clearPicks()
    bringSongOf(isLook(next) ? next : look)
  }

  return {
    choice,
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
    clearPicks,
    setPackPick,
    setSongPick,
    setVisitorSong,
  }
}

export type Settings = ReturnType<typeof useSettings>
