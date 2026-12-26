import type { CSSProperties } from 'react'
import { themes, type Theme } from '../data'

// a style object that may also set CSS variables, like { '--i': 2 }
export type CssVars = CSSProperties & Record<`--${string}`, string | number>

// There are four card colours in a theme, so cards and tiles take them in turn.
const CARD_COLOURS = 4

// the fill (--cb) and text colour (--cf) of the card or tile at this place in its list
export const cardColours = (index: number): CssVars => ({
  '--cb': `var(--c${index % CARD_COLOURS}-bg)`,
  '--cf': `var(--c${index % CARD_COLOURS}-fg)`,
})

// an unknown id (say an old saved one) falls back to the first theme
export const themeById = (id: string): Theme => themes.find((t) => t.id === id) ?? themes[0]

// The brightness of a '#rrggbb' colour as the eye sees it, 0 to 255.
const brightness = (hex: string) => {
  const red = parseInt(hex.slice(1, 3), 16)
  const green = parseInt(hex.slice(3, 5), 16)
  const blue = parseInt(hex.slice(5, 7), 16)
  return red * 0.3 + green * 0.59 + blue * 0.11
}
// A light theme has dark text on a brighter page. Autumn's orange counts, although it is not pale.
export const isLight = (theme: Theme) => brightness(theme.bg) > brightness(theme.fg)

// Puts the theme's colours on <html> as CSS variables. All the styles read their colours from these.
export function applyTheme(theme: Theme) {
  const root = document.documentElement.style
  root.setProperty('--bg', theme.bg)
  root.setProperty('--fg', theme.fg)
  root.setProperty('--bg2', theme.bg2)
  root.setProperty('--fg2', theme.fg2)
  root.setProperty('--accent', theme.accent)
  root.setProperty('--on-accent', theme.onAccent)
  root.setProperty('--tint', theme.tint)
  theme.cards.forEach(([bg, fg], i) => {
    root.setProperty(`--c${i}-bg`, bg)
    root.setProperty(`--c${i}-fg`, fg)
  })
  // the browser bar and scrollbars follow the theme too
  root.colorScheme = isLight(theme) ? 'light' : 'dark'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bg)
}
