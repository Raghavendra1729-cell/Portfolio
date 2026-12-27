import type { Look, LookChoice, LookInfo } from './types.ts'

// Every look the site has, in the order the picker shows them and "Change theme" walks them:
// the four seasons. Each one is a theme (themes.ts), songs
// (ids from SONGS in sound/catalog.ts) and a click sound. The first song is the look's signature
// song, played on a first visit. Later visits draw one of them at random. Its type and motion are
// in styles/seasons.css and lib/season.ts under the same id.
export const LOOKS: LookInfo[] = [
  {
    id: 'winter',
    name: 'Winter',
    fx: 'Snow',
    theme: 'frost',
    songs: ['firstsnow', 'drift', 'fireplace', 'tea'],
    pack: 'glass',
  },
  {
    id: 'spring',
    name: 'Spring',
    fx: 'Sakura',
    theme: 'sakura',
    songs: ['hotsprings', 'florist', 'cat'],
    pack: 'bubble',
  },
  {
    id: 'monsoon',
    name: 'Monsoon',
    fx: 'Rain',
    theme: 'pine',
    songs: ['rainyforest', 'morning', 'ocean'],
    pack: 'drop',
  },
  {
    id: 'autumn',
    name: 'Autumn',
    fx: 'Leaves',
    theme: 'ember',
    songs: ['autumn', 'seasons', 'mocha', 'nightdriving'],
    pack: 'wood',
  },
]

// the look the site opens in until the visitor picks something else
export const DEFAULT_LOOK: Look = 'winter'

export const isLook = (value: string): value is Look => LOOKS.some((look) => look.id === value)
// What a saved pf2-season value means. Nothing saved, or anything else (an old 'auto', a look that
// no longer exists, edited by hand), means the default look.
export const choiceOf = (value: string): LookChoice =>
  isLook(value) || value === 'none' || value === 'random' ? value : DEFAULT_LOOK

export const lookInfo = (id: Look): LookInfo => LOOKS.find((look) => look.id === id) ?? LOOKS[0]

// the look after this one in the list, going round to the first again
export const lookAfter = (id: Look): Look => LOOKS[(LOOKS.findIndex((look) => look.id === id) + 1) % LOOKS.length].id

// a random look, never the one given in `not`
export const drawLook = (not = ''): Look => {
  const others = LOOKS.filter((look) => look.id !== not)
  return others[Math.floor(Math.random() * others.length)].id
}
