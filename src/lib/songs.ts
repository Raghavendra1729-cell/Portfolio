// Which song plays: the draw for this visit, the order "Next" walks, and the groups shown in
// "Look and sound".
import { choiceOf, DEFAULT_LOOK, lookInfo, lookOfChoice, LOOKS, type Look } from '../data'
import { SONGS } from '../sound'
import { keep, saved } from './storage'

// a random one of the look's songs, never the one given in `not`
export const draw = (look: Look, not = '') => {
  const { songs } = lookInfo(look)
  const list = songs.filter((id) => id !== not)
  return list[Math.floor(Math.random() * list.length)] ?? songs[0]
}

// The look is the one the visitor saved (Paper if none, or the calendar's season for Automatic),
// so it stays the same for someone who comes back. The song is drawn per visit: the look's
// signature song on a browser's first visit, after that a random one of the look's songs, never the
// same as last visit. The last draw is kept in pf2-drawn, apart from pf2-song (a song the visitor picked, which
// always wins). This runs once per page load, outside React, so Strict Mode cannot draw twice.
export const visitSong = (() => {
  try {
    const look = lookOfChoice(choiceOf(saved('season')))
    const last = saved('drawn')
    const id = last ? draw(look, last) : lookInfo(look).songs[0]
    keep('drawn', id)
    return id
  } catch {
    return lookInfo(DEFAULT_LOOK).songs[0]
  }
})()

// "Next" walks the look's own songs first, then every other song
export const order = (look: Look) => {
  const own = lookInfo(look).songs
  return [...own, ...SONGS.map((song) => song.id).filter((id) => !own.includes(id))]
}

// the song after this one in a list, going round to the start again
export const after = (list: string[], id: string) => list[(list.indexOf(id) + 1) % list.length]

export type SongGroup = { title: string; ids: string[] }

// Songs grouped by look, the look on screen first. Songs that belong to no look go last as
// free picks.
export function songGroups(onScreen: Look): SongGroup[] {
  const onScreenFirst = [...LOOKS].sort((a, b) => Number(b.id === onScreen) - Number(a.id === onScreen))
  const inALook = (id: string) => LOOKS.some((look) => look.songs.includes(id))
  return [
    ...onScreenFirst.map((look) => ({ title: look.name, ids: look.songs })),
    { title: 'Any time', ids: SONGS.map((song) => song.id).filter((id) => !inALook(id)) },
  ]
}
