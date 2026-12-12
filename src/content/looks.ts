import type { Look, LookChoice, LookInfo, Season } from './types.ts'

// Every look the site has, in the order the picker shows them and "Change theme" walks them:
// the four seasons, then the two that are not seasons. Each one is a theme (themes.ts), songs
// (ids from SONGS in sound/catalog.ts) and a click sound. The first song is the look's signature
// song, played on a first visit. Later visits draw one of them at random. Its type and motion are
// in styles/seasons.css and lib/season.ts under the same id.
export const LOOKS: LookInfo[] = [
  {
    id: 'winter',
    name: 'Winter',
    fx: 'Snow',
    theme: 'cobalt',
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
  { id: 'autumn', name: 'Autumn', fx: 'Leaves', theme: 'ember', songs: ['autumn', 'seasons', 'mocha'], pack: 'wood' },
  {
    id: 'midnight',
    name: 'Midnight',
    fx: 'Dark',
    theme: 'noir',
    songs: ['nightdriving', 'night', 'late'],
    pack: 'keys',
  },
  { id: 'paper', name: 'Paper', fx: 'Cream', theme: 'paper', songs: ['cafe', 'focus', 'light'], pack: 'type' },
]

const SEASONS: Season[] = ['winter', 'spring', 'monsoon', 'autumn']

// what a visitor who has saved nothing gets
export const DEFAULT_LOOK: Look = 'paper'

export const isLook = (value: string): value is Look => LOOKS.some((look) => look.id === value)
// What a saved pf2-season value means. An empty or unknown value (nothing saved, or edited by hand)
// means the default look, so Automatic has to be saved as 'auto'.
export const choiceOf = (value: string): LookChoice =>
  isLook(value) || value === 'auto' || value === 'none' ? value : DEFAULT_LOOK
// only a season has something falling over the cover
export const isSeason = (look: Look): look is Season => (SEASONS as Look[]).includes(look)

export const lookInfo = (id: Look): LookInfo => LOOKS.find((look) => look.id === id) ?? LOOKS[0]

// the look after this one in the list, going round to the first again
export const lookAfter = (id: Look): Look => LOOKS[(LOOKS.findIndex((look) => look.id === id) + 1) % LOOKS.length].id

// the season by the calendar: December to February is winter, March to May spring,
// June to September monsoon, October and November autumn
export function seasonNow(): Season {
  const m = new Date().getMonth()
  if (m === 11 || m <= 1) return 'winter'
  if (m <= 4) return 'spring'
  if (m <= 8) return 'monsoon'
  return 'autumn'
}

// the look a choice puts on screen
export const lookOfChoice = (choice: LookChoice): Look =>
  choice === 'auto' || choice === 'none' ? seasonNow() : choice
