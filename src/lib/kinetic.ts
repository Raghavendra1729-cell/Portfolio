// The giant lines: each one is sized to fill its container's width, and its letters get wider
// and heavier under the cursor. Kinetic.tsx draws the letters, this file moves them.
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { calm } from './motion'

// the resting width and weight, used when the season's CSS variables cannot be read
const REST = { width: 88, weight: 800 }
const MEASURE_PX = 200 // the font size the letters are measured at
const FILL = 0.97 // the line fills this much of its container
const REACH = 0.13 // how far the cursor's pull reaches, as a share of the line's width
const WIDTH_SWING = 62
const WIDTH_RANGE = { min: 62, max: 125 }
const WEIGHT_DROP = 180 // letters far from the cursor get this much lighter
const WEIGHT_SWING = 280
const WEIGHT_MAX = 900
const EASE = 0.14 // how much of the way a letter moves towards its target on each frame
const CLOSE_ENOUGH = { width: 0.05, weight: 0.5 }

// each letter's width and weight now, and the ones it is moving towards
type Letter = { span: HTMLElement; width: number; weight: number; toWidth: number; toWeight: number }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

// `cap` limits the font size to a share of the screen height (0 for no limit).
// It gives back the function that stops everything.
export function startKinetic(el: HTMLElement, cap: number) {
  // the resting width and weight come from the season (--g-wdth and --g-wght in styles/seasons.css)
  const rest = { ...REST }
  const readRest = () => {
    const style = getComputedStyle(el)
    rest.width = parseFloat(style.getPropertyValue('--g-wdth')) || REST.width
    rest.weight = parseFloat(style.getPropertyValue('--g-wght')) || REST.weight
  }
  readRest()
  const letters: Letter[] = [...el.querySelectorAll<HTMLElement>('span')].map((span) => ({
    span,
    width: rest.width,
    weight: rest.weight,
    toWidth: rest.width,
    toWeight: rest.weight,
  }))

  const fit = () => {
    el.style.fontSize = MEASURE_PX + 'px'
    // the monsoon lean (a skew) makes every letter's box wider, so it is taken off while measuring
    el.style.transform = 'none'
    const lettersWidth = letters.reduce((sum, letter) => sum + letter.span.getBoundingClientRect().width, 0)
    el.style.transform = ''
    const size = (MEASURE_PX * el.clientWidth * FILL) / lettersWidth
    el.style.fontSize = (cap ? Math.min(size, cap * window.innerHeight) : size) + 'px'
    ScrollTrigger.refresh()
  }
  document.fonts.ready.then(fit)
  window.addEventListener('resize', fit)

  // a new season changes the letter widths, so the letters go back to rest and the line is fitted again
  const season = new MutationObserver(() => {
    readRest()
    letters.forEach((letter) => {
      letter.width = letter.toWidth = rest.width
      letter.weight = letter.toWeight = rest.weight
      letter.span.style.fontVariationSettings = ''
    })
    fit()
  })
  season.observe(document.documentElement, { attributes: true, attributeFilter: ['data-season'] })

  const stopFitting = () => {
    window.removeEventListener('resize', fit)
    season.disconnect()
  }
  if (calm) return stopFitting

  // letters near the cursor get wider and heavier, and the others narrower, so the line keeps its length
  const stretch = (e: PointerEvent) => {
    const reach = el.clientWidth * REACH
    const pull = letters.map(({ span }) => {
      const box = span.getBoundingClientRect()
      const distance = (e.clientX - (box.left + box.width / 2)) / reach
      return Math.exp(-distance * distance)
    })
    const mean = pull.reduce((sum, p) => sum + p, 0) / pull.length
    letters.forEach((letter, i) => {
      letter.toWidth = clamp(rest.width + WIDTH_SWING * (pull[i] - mean), WIDTH_RANGE.min, WIDTH_RANGE.max)
      letter.toWeight = Math.min(WEIGHT_MAX, rest.weight - WEIGHT_DROP + WEIGHT_SWING * pull[i])
    })
  }
  const relax = () =>
    letters.forEach((letter) => {
      letter.toWidth = rest.width
      letter.toWeight = rest.weight
    })
  el.addEventListener('pointermove', stretch)
  el.addEventListener('pointerleave', relax)

  let frame = 0
  const ease = () => {
    letters.forEach((letter) => {
      const widthLeft = letter.toWidth - letter.width
      const weightLeft = letter.toWeight - letter.weight
      if (Math.abs(widthLeft) < CLOSE_ENOUGH.width && Math.abs(weightLeft) < CLOSE_ENOUGH.weight) return
      letter.width += widthLeft * EASE
      letter.weight += weightLeft * EASE
      letter.span.style.fontVariationSettings = `"wdth" ${letter.width.toFixed(1)}, "wght" ${letter.weight.toFixed(0)}`
    })
    frame = requestAnimationFrame(ease)
  }
  frame = requestAnimationFrame(ease)

  return () => {
    cancelAnimationFrame(frame)
    stopFitting()
    el.removeEventListener('pointermove', stretch)
    el.removeEventListener('pointerleave', relax)
  }
}
