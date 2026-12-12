import { useLayoutEffect } from 'react'
import { applyTheme, themeById } from '../lib/theme'

// Puts the look on <html>: the theme's colours as CSS variables, and the look's id as data-season
// ('none' for "Nothing falling"), which drives the type, ribbon marks and flips (styles/seasons.css
// and lib/season.ts). Layout effects, so the first paint already has the right colours.
export function usePageLook(theme: string, onPage: string) {
  useLayoutEffect(() => applyTheme(themeById(theme)), [theme])
  useLayoutEffect(() => {
    document.documentElement.dataset.season = onPage
  }, [onPage])
}
