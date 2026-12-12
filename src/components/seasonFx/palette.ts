// colours come from the current theme so the falling bits always match the page
import type { Season, Theme } from '../../data'
import { isLight } from '../../lib/theme'

export type Palette = {
  soft: string // snow, rain and the rings rain leaves
  accent: string
  bits: string[] // a falling bit takes one of these at random
  alpha: number
}

const WHITE = '#ffffff'

export function paletteFor(kind: Season, theme: Theme): Palette {
  const light = isLight(theme)
  const soft = light ? theme.fg : WHITE
  const { accent } = theme
  const bits: Record<Season, string[]> = {
    winter: [soft],
    spring: [accent, accent, light ? WHITE : theme.fg],
    monsoon: [soft],
    autumn: [accent, accent, light ? theme.fg : theme.fg2],
  }
  // snow and rain are faint on a light page, or they would look like dirt
  const alpha: Record<Season, number> = {
    winter: light ? 0.28 : 0.85,
    spring: 0.9,
    monsoon: light ? 0.28 : 0.4,
    autumn: 0.9,
  }
  return { soft, accent, bits: bits[kind], alpha: alpha[kind] }
}
