// The monsoon's own detail: rain leaves rings where it lands, and a click leaves an accent ring.
import { FULL_CIRCLE, type Stage } from './stage'

// t counts seconds since the ring started (a negative t is a ring that starts a little later),
// life is how long it lasts, max its widest radius, w its line width and a its starting alpha
type Ring = { x: number; y: number; max: number; t: number; life: number; c: string; w: number; a: number }

const MOST_RAIN_RINGS = 40
const FLATNESS = 0.36 // rings are flat ellipses, like rain on a wet floor

export function createRings(stage: Stage) {
  let rings: Ring[] = []
  return {
    // a small ring where a raindrop landed
    rain: (x: number, y: number, colour: string) => {
      if (rings.length >= MOST_RAIN_RINGS) return
      rings.push({ x, y, max: 8 + Math.random() * 10, t: 0, life: 0.55, c: colour, w: 1, a: 0.7 })
    },
    // a click: a big ring, and a smaller one right behind it
    click: (x: number, y: number, colour: string) => {
      rings.push({ x, y, max: 90, t: 0, life: 1.2, c: colour, w: 3, a: 0.95 })
      rings.push({ x, y, max: 52, t: -0.18, life: 1, c: colour, w: 2, a: 0.8 })
    },
    // moves every ring on by dt seconds and draws the ones still alive
    draw: (dt: number) => {
      const { ctx } = stage
      rings = rings.filter((ring) => {
        ring.t += dt
        if (ring.t < 0) return true
        const age = ring.t / ring.life
        if (age >= 1) return false
        // it grows fast at first and slows down as it fades
        const radius = ring.max * (1 - (1 - age) ** 3)
        ctx.globalAlpha = ring.a * (1 - age)
        ctx.strokeStyle = ring.c
        ctx.lineWidth = ring.w
        ctx.beginPath()
        ctx.ellipse(ring.x, ring.y, radius, radius * FLATNESS, 0, 0, FULL_CIRCLE)
        ctx.stroke()
        return true
      })
    },
  }
}
