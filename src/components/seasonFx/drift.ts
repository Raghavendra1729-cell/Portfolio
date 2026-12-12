// Winter's own detail: snow slowly collects into a drift along the bottom of the cover.
import type { Stage } from './stage'

const TALLEST = 16
const PER_FLAKE = 0.05
// a drift of a few pixels looks like a stray line, so it only shows once it has some height and fades in
const SHOWS_FROM = 6
const FADE_OVER = 5
const ALPHA = 0.95
const STEP = 16 // the outline is drawn as a point every 16 px

export function createDrift(stage: Stage, colour: string) {
  let height = 0
  // soft mounds, never a flat line
  const heightAt = (x: number) => height * (0.55 + 0.45 * Math.sin(x / 97 + 1) * Math.sin(x / 53 + 2))

  return {
    // true when a flake at this spot has reached the snow on the ground
    reached: (x: number, y: number) => y >= stage.height - heightAt(x),
    // each flake that reaches the drift makes it a little higher, up to 16 px
    grow: () => {
      height = Math.min(TALLEST, height + PER_FLAKE)
    },
    draw: () => {
      if (height <= SHOWS_FROM) return
      const { ctx, width: W, height: H } = stage
      ctx.globalAlpha = ALPHA * Math.min(1, (height - SHOWS_FROM) / FADE_OVER)
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.moveTo(0, H)
      for (let x = 0; x <= W + STEP; x += STEP) ctx.lineTo(x, H - heightAt(x))
      ctx.lineTo(W, H)
      ctx.fill()
    },
  }
}
