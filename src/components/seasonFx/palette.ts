// colours come from the current theme so the falling bits always match the page
import type { Season, Theme } from '../../data'
import { isLight } from '../../lib/theme'
import { SNOW_WHITE } from './flakes'

export type Palette = {
  soft: string // snow, rain and the rings rain leaves
  accent: string
  edge: string // the soft edge of the snow drift
  bits: string[] // a falling bit takes one of these at random
  alpha: number
}

const WHITE = '#ffffff'
// icy blue greys, so snow reads as snow on the pale winter page and not as dirt
const ICE = '#7fb2c9'
const ICE_PALE = '#a9cddd'
const DRIFT = '#e2f0f7'

export function paletteFor(kind: Season, theme: Theme): Palette {
  const light = isLight(theme)
  const soft = kind === 'winter' ? DRIFT : light ? theme.fg : WHITE
  const { accent } = theme
  const bits: Record<Season, string[]> = {
    winter: [ICE, ICE, ICE_PALE, SNOW_WHITE],
    spring: [accent, accent, light ? WHITE : theme.fg],
    monsoon: [soft],
    // cream, burgundy and amber leaves
    autumn: [accent, theme.bg2, theme.cards[2][0]],
  }
  // rain is faint on a light page, or it would look like dirt. Snow sets its own, per depth.
  const alpha: Record<Season, number> = {
    winter: 1,
    spring: 0.9,
    monsoon: light ? 0.28 : 0.4,
    autumn: 0.9,
  }
  return { soft, accent, edge: ICE_PALE, bits: bits[kind], alpha: alpha[kind] }
}
