// Winter's own detail: snow slowly collects into a drift along the bottom of the cover.
import type { Stage } from './stage'

const TALLEST = 24
const PER_FLAKE = 0.1
// a drift of a few pixels looks like a stray line, so it only shows once it has some height and fades in
const SHOWS_FROM = 6
const FADE_OVER = 5
const ALPHA = 0.95
const STEP = 16 // the outline is drawn as a point every 16 px
// two see through strokes under the fill, so the edge of the snow looks soft
const EDGES = [
  { width: 9, alpha: 0.25 },
  { width: 4, alpha: 0.6 },
]

export function createDrift(stage: Stage, colour: string, edge: string) {
  let height = 0
  // soft mounds, never a flat line
  const heightAt = (x: number) => height * (0.55 + 0.45 * Math.sin(x / 97 + 1) * Math.sin(x / 53 + 2))

  return {
    // true when a flake at this spot has reached the snow on the ground
    reached: (x: number, y: number) => y >= stage.height - heightAt(x),
    // each flake that reaches the drift makes it a little higher, up to 24 px
    grow: () => {
      height = Math.min(TALLEST, height + PER_FLAKE)
    },
    draw: () => {
      if (height <= SHOWS_FROM) return
      const { ctx, width: W, height: H } = stage
      const fade = Math.min(1, (height - SHOWS_FROM) / FADE_OVER)
      ctx.beginPath()
      for (let x = 0; x <= W + STEP; x += STEP) ctx.lineTo(x, H - heightAt(x))
      ctx.strokeStyle = edge
      for (const { width, alpha } of EDGES) {
        ctx.lineWidth = width
        ctx.globalAlpha = alpha * fade
        ctx.stroke()
      }
      ctx.globalAlpha = ALPHA * fade
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.moveTo(0, H)
      for (let x = 0; x <= W + STEP; x += STEP) ctx.lineTo(x, H - heightAt(x))
      ctx.lineTo(W, H)
      ctx.fill()
    },
  }
}
