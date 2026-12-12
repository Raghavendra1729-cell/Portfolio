// The shapes that fall: a snowflake, a raindrop, and a petal or leaf.
import { FULL_CIRCLE } from './stage'

type Ctx = CanvasRenderingContext2D
export type LeafShape = 'petal' | 'leaf'

const DROP = { width: 1.3, lean: 5, length: 26 }

export function drawFlake(ctx: Ctx, x: number, y: number, radius: number) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, FULL_CIRCLE)
  ctx.fill()
}

export function drawRaindrop(ctx: Ctx, x: number, y: number) {
  ctx.lineWidth = DROP.width
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x - DROP.lean, y + DROP.length)
  ctx.stroke()
}

type Leaf = { x: number; y: number; r: number; spin: number; c: string }

// squash flattens the shape, so a tumbling leaf looks like it turns its edge to you
export function drawLeaf(ctx: Ctx, shape: LeafShape, { x, y, r, spin, c }: Leaf, squash: number) {
  ctx.save()
  ctx.fillStyle = c
  ctx.translate(x, y)
  ctx.rotate(spin)
  ctx.scale(1, squash)
  ctx.beginPath()
  if (shape === 'petal') {
    ctx.moveTo(0, -r)
    ctx.bezierCurveTo(r, -r * 0.6, r * 0.7, r, 0, r * 0.75)
    ctx.bezierCurveTo(-r * 0.7, r, -r, -r * 0.6, 0, -r)
  } else {
    ctx.moveTo(0, -r * 1.3)
    ctx.quadraticCurveTo(r, 0, 0, r * 1.3)
    ctx.quadraticCurveTo(-r, 0, 0, -r * 1.3)
  }
  ctx.fill()
  ctx.restore()
}
