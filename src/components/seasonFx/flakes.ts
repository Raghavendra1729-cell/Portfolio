// Winter's snowflakes: three crystal designs in three depths. Each one is drawn once on a small
// canvas of its own, and after that it is only copied onto the cover, which is cheap.
import { SHARPEST, TURN } from './stage'

// share: how many of the flakes are at this depth. size and speed: the least, and the spread on top.
// line: how thick the arms are. The far ones are small and faint, the near ones big and see through.
export const LAYERS = [
  { share: 0.55, size: [4, 3], speed: [18, 14], line: 1.1, alpha: 0.6 },
  { share: 0.33, size: [8, 4], speed: [32, 18], line: 1.5, alpha: 0.85 },
  { share: 0.12, size: [16, 10], speed: [26, 14], line: 2.1, alpha: 0.6 },
] as const

export const SNOW_WHITE = '#ffffff'
const WHITE_EDGE = '#8fbdd4'
const NEAR = LAYERS.length - 1

// the side branches of one arm: how far out they start and how long they are (1 is the whole arm)
const DESIGNS = [
  [
    [0.42, 0.34],
    [0.68, 0.24],
  ],
  [[0.55, 0.42]],
  [
    [0.3, 0.18],
    [0.74, 0.3],
  ],
]
export const DESIGN_COUNT = DESIGNS.length
const BRANCH_ANGLE = TURN / 6

// the depth of the flake at this place in the list, so the far ones are always drawn first
export function depthOf(place: number) {
  let upTo = 0
  const depth = LAYERS.findIndex((layer) => place < (upTo += layer.share))
  return depth < 0 ? NEAR : depth
}

function traceCrystal(ctx: CanvasRenderingContext2D, design: number, radius: number) {
  ctx.beginPath()
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm * TURN) / 6
    const at = (far: number) => [Math.cos(angle) * radius * far, Math.sin(angle) * radius * far] as const
    ctx.moveTo(0, 0)
    ctx.lineTo(...at(1))
    for (const [from, length] of DESIGNS[design]) {
      const [x, y] = at(from)
      for (const side of [-1, 1]) {
        const out = angle + side * BRANCH_ANGLE
        ctx.moveTo(x, y)
        ctx.lineTo(x + Math.cos(out) * radius * length, y + Math.sin(out) * radius * length)
      }
    }
  }
}

function renderCrystal(design: number, depth: number, colour: string) {
  const { size, line } = LAYERS[depth]
  const radius = size[0] + size[1]
  const half = radius + line * 2
  const density = Math.min(window.devicePixelRatio || 1, SHARPEST)
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = Math.ceil(half * 2 * density)
  const ctx = sprite.getContext('2d')!
  ctx.scale(density, density)
  ctx.translate(half, half)
  ctx.lineCap = 'round'
  traceCrystal(ctx, design, radius)
  // a white flake would vanish on the pale page, so it gets a faint blue edge
  if (colour === SNOW_WHITE) {
    ctx.strokeStyle = WHITE_EDGE
    ctx.lineWidth = line * 2.4
    ctx.stroke()
  }
  ctx.strokeStyle = colour
  ctx.lineWidth = line
  ctx.stroke()
  return { sprite, half, radius }
}

export type Flake = { x: number; y: number; r: number; spin: number; c: string; depth: number; shape: number }

export function createFlakes(ctx: CanvasRenderingContext2D) {
  const made = new Map<string, ReturnType<typeof renderCrystal>>()
  const crystal = (design: number, depth: number, colour: string) => {
    const key = `${design} ${depth} ${colour}`
    const found = made.get(key) ?? renderCrystal(design, depth, colour)
    made.set(key, found)
    return found
  }
  // squash below 1 narrows the flake, so it looks like it is turning in the air
  return ({ x, y, r, spin, c, depth, shape }: Flake, squash = 1) => {
    const { sprite, half, radius } = crystal(shape, depth, c)
    const side = half * (r / radius)
    ctx.save()
    ctx.globalAlpha = LAYERS[depth].alpha
    ctx.translate(x, y)
    ctx.scale(squash, 1)
    ctx.rotate(spin)
    ctx.drawImage(sprite, -side, -side, side * 2, side * 2)
    ctx.restore()
  }
}

// only the big near flakes turn in 3D
export const squashOf = (depth: number, sway: number) =>
  depth === NEAR ? 0.4 + 0.6 * Math.abs(Math.cos(sway * 0.6)) : 1

// a gentle push away from the pointer, for flakes that are close to it
const PUSH = { reach: 110, speed: 120 }
export function pushAway(flake: { x: number; y: number }, pointer: { x: number; y: number }, dt: number) {
  const dx = flake.x - pointer.x
  const dy = flake.y - pointer.y
  const distance = Math.hypot(dx, dy)
  if (distance === 0 || distance > PUSH.reach) return
  const step = (PUSH.speed * (1 - distance / PUSH.reach) * dt) / distance
  flake.x += dx * step
  flake.y += dy * step
}
