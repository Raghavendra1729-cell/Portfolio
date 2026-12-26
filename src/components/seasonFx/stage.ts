// The canvas the season is drawn on, with its size in CSS pixels. The size changes when the
// window does, so everything reads it from here each frame.
export type Stage = { ctx: CanvasRenderingContext2D; width: number; height: number }

export const SHARPEST = 2 // very dense screens are drawn at 2x at most, more only costs time

export function fitStage(stage: Stage, canvas: HTMLCanvasElement) {
  const density = Math.min(window.devicePixelRatio || 1, SHARPEST)
  stage.width = canvas.clientWidth
  stage.height = canvas.clientHeight
  canvas.width = stage.width * density
  canvas.height = stage.height * density
  stage.ctx.setTransform(density, 0, 0, density, 0, 0)
}

export const TURN = Math.PI * 2
// the canvas calls take an end angle. Anything past a full turn draws the whole circle.
export const FULL_CIRCLE = 7
