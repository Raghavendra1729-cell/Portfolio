// The click sound packs and the songs the visitor can pick in "Look and sound".

export type Pack = { id: string; name: string }
// a song with a file is a recording in public/music. One without is made in the browser.
export type SongInfo = { id: string; name: string; mood: string; file?: string; gain?: number }

export const PACKS: Pack[] = [
  { id: 'pop', name: 'Soft pop' },
  { id: 'wood', name: 'Wood tick' },
  { id: 'glass', name: 'Glass' },
  { id: 'keys', name: 'Keyboard' },
  { id: 'bubble', name: 'Bubble' },
  { id: 'drop', name: 'Water drop' },
  { id: 'chime', name: 'Chime' },
  { id: 'arcade', name: 'Arcade' },
  { id: 'type', name: 'Typewriter' },
]

// gain evens out the recorded tracks. I measured each file's RMS level (they were up to 11 dB apart)
// and gain brings every one to about -15 dBFS. The element volume is 0.45 times this.
export const SONGS: SongInfo[] = [
  { id: 'firstsnow', name: 'First Snow', mood: 'lo-fi, HoliznaCC0', file: '/music/first-snow.m4a', gain: 0.85 },
  { id: 'drift', name: 'Snow Drift', mood: 'lo-fi, HoliznaCC0', file: '/music/snow-drift.m4a', gain: 0.47 },
  { id: 'fireplace', name: 'Fire Place', mood: 'lo-fi, HoliznaCC0', file: '/music/fire-place.m4a', gain: 0.95 },
  { id: 'tea', name: 'A cup of tea', mood: 'lo-fi, TAD', file: '/music/a-cup-of-tea.m4a', gain: 1.27 },
  { id: 'hotsprings', name: 'Hot Springs Town', mood: 'koto, Kistol', file: '/music/hot-springs-town.m4a', gain: 1.05 },
  { id: 'florist', name: 'Florist', mood: 'lo-fi, TAD', file: '/music/florist.m4a', gain: 1.33 },
  { id: 'cat', name: 'Cat cafe', mood: 'lo-fi, TAD', file: '/music/cat-cafe.m4a', gain: 1.53 },
  { id: 'rainyforest', name: 'Rainy Forest', mood: 'lo-fi, TAD', file: '/music/rainy-forest.m4a', gain: 0.89 },
  { id: 'morning', name: 'Morning rain', mood: 'lo-fi, TAD', file: '/music/morning-rain.m4a', gain: 1.64 },
  { id: 'ocean', name: 'Oceanside', mood: 'lo-fi, TAD', file: '/music/oceanside.m4a', gain: 0.98 },
  { id: 'autumn', name: 'Autumn', mood: 'lo-fi, HoliznaCC0', file: '/music/autumn.m4a', gain: 0.65 },
  { id: 'seasons', name: 'Seasons Change', mood: 'lo-fi, HoliznaCC0', file: '/music/seasons-change.m4a', gain: 0.6 },
  { id: 'mocha', name: 'Mocha Frapp', mood: 'jazzy, Pro Sensory', file: '/music/mocha-frapp.m4a', gain: 0.93 },
  {
    id: 'nightdriving',
    name: 'Night Driving',
    mood: 'lo-fi, HoliznaCC0',
    file: '/music/night-driving.m4a',
    gain: 0.71,
  },
  { id: 'late', name: 'Late shift', mood: 'slow lo-fi keys, generated' },
  { id: 'night', name: 'Night drive', mood: 'synth arpeggio, generated' },
  { id: 'rain', name: 'Rain room', mood: 'rain and soft pads, generated' },
  { id: 'light', name: 'First light', mood: 'bright plucks, generated' },
  { id: 'snow', name: 'Snowfall', mood: 'music box, generated' },
  { id: 'bloom', name: 'Sakura', mood: 'slow koto plucks, generated' },
  { id: 'focus', name: 'Deep focus', mood: 'calm, no beat, generated' },
  { id: 'cafe', name: 'Corner cafe', mood: 'easy jazz keys, generated' },
]

export const songById = (id: string) => SONGS.find((song) => song.id === id)
export const songName = (id: string) => songById(id)?.name ?? ''
export const isRecorded = (id: string) => Boolean(songById(id)?.file)
