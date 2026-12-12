import { useEffect, useRef } from 'react'
import type { Falling } from '../data'
import { calm } from '../lib/motion'
import { themeById } from '../lib/theme'
import { startSeason } from './seasonFx/scene'
import { callOffStorm } from './seasonFx/storm'

type SeasonFxProps = { kind: Falling; theme: string }

/* Snow, petals, rain or leaves falling over the cover, behind the text. Each season also has one
   detail of its own: snow slowly collects into a drift along the bottom, a gust blows the petals
   sideways now and then and a click throws a few, rain leaves rings where it lands and a click leaves
   an accent ring, and leaves pile up at the bottom until a quick sweep of the pointer scatters them. */
export function SeasonFx({ kind, theme }: SeasonFxProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (kind === 'none') callOffStorm()
    if (calm || kind === 'none' || !ref.current) return
    return startSeason(ref.current, kind, themeById(theme))
  }, [kind, theme])
  return <canvas className="season-fx" ref={ref} aria-hidden="true" />
}
