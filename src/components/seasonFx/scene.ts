// Runs one season on the cover's canvas: makes the falling bits, listens to the pointer and
// redraws everything on each frame. The details of each season are in the files next to this one.
import type { Season, Theme } from '../../data'
import { between } from '../../lib/random'
import { FALL, isOffScreen, makeBit, moveBit, type Bit } from './bits'
import { createDrift } from './drift'
import { DESIGN_COUNT, createFlakes, pushAway, squashOf } from './flakes'
import { paletteFor } from './palette'
import { createPile } from './pile'
import { createRings } from './rings'
import { drawLeaf, drawRaindrop } from './shapes'
import { fitStage, type Stage } from './stage'
import { scheduleStorm, stormFlash, stormStrength } from './storm'
import { createThrown, type Thrown } from './thrown'

const LONGEST_FRAME = 0.05 // seconds. After a pause the bits move on by this much at most.
const STORM_SPEED_UP = 0.35
const FLAKE_GRAVITY = 60 // clicked snow floats down, much slower than petals
const SQUASH = 0.6 // thrown petals and leaves are seen a little from the side
// spring: a gust every 20 to 40 seconds, the first one a little sooner
const GUST = {
  firstAfter: [8000, 12000], // ms: the least, and the random spread on top of it
  every: [20000, 20000],
  ms: 2600,
  push: 300,
  stormPush: 200,
} as const
const BUSY = 'a,button,[role=button],input,textarea'

// It gives back the function that stops the season and clears the canvas.
export function startSeason(canvas: HTMLCanvasElement, kind: Season, theme: Theme) {
  const ctx = canvas.getContext('2d')
  const host = canvas.parentElement
  if (!ctx || !host) return () => {}

  const stage: Stage = { ctx, width: 0, height: 0 }
  const resize = () => fitStage(stage, canvas)
  resize()
  window.addEventListener('resize', resize)

  const palette = paletteFor(kind, theme)
  // a narrow screen gets fewer snowflakes, or the text would drown in them
  const room = kind === 'winter' ? Math.max(0.45, Math.min(1, stage.width / 1200)) : 1
  const count = Math.round(FALL[kind].count * room)
  const fresh = (i: number) => makeBit(kind, stage, palette.bits, true, (i % count) / count)
  // twice as many as needed, so a storm can wake the second half. Parked ones are not drawn.
  const bits: Bit[] = Array.from({ length: count * 2 }, (_, i) => ({
    ...makeBit(kind, stage, palette.bits, false, (i % count) / count),
    park: i >= count,
  }))

  // the extras: thrown petals, flakes and leaves (with gravity), rings, the leaf pile and the snow drift
  const drawFlake = createFlakes(ctx)
  const shape = kind === 'spring' ? 'petal' : 'leaf'
  const thrown =
    kind === 'winter'
      ? createThrown(
          stage,
          (one: Thrown) => drawFlake({ ...one, depth: 1, shape: Math.floor(one.r) % DESIGN_COUNT }),
          FLAKE_GRAVITY,
        )
      : createThrown(stage, (one: Thrown) => drawLeaf(ctx, shape, one, SQUASH))
  const rings = createRings(stage)
  const pile = createPile(stage)
  const drift = createDrift(stage, palette.soft, palette.edge)
  let gustAt = performance.now() + between(GUST.firstAfter)
  let gustFrom = -1e9
  scheduleStorm()

  // pointer: a click on an empty part of the cover throws snow (winter) or petals (spring), or leaves
  // a ring (monsoon). Winter's flakes move out of the pointer's way. A fast sweep low over the cover scatters the leaf pile (autumn).
  const onCanvas = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest?.(BUSY)) return
    const { x, y } = onCanvas(e)
    if (kind === 'winter' || kind === 'spring') thrown.burst(x, y, palette.bits)
    if (kind === 'monsoon') rings.click(x, y, palette.accent)
  }
  let lastX = 0
  let lastMove = 0
  let pointer: { x: number; y: number } | null = null
  const leave = () => {
    pointer = null
  }
  const move = (e: PointerEvent) => {
    if (kind === 'winter') pointer = onCanvas(e)
    if (kind !== 'autumn' || pile.isEmpty()) return
    const { x, y } = onCanvas(e)
    const now = performance.now()
    const speed = ((x - lastX) / Math.max(1, now - lastMove)) * 1000
    lastX = x
    lastMove = now
    pile.sweep(x, y, speed).forEach(thrown.add)
  }
  host.addEventListener('pointerdown', down)
  host.addEventListener('pointermove', move)
  host.addEventListener('pointerleave', leave)

  // the sideways push on the petals right now, 0 between gusts
  const gust = (now: number, storm: number) => {
    if (kind !== 'spring') return 0
    if (now > gustAt) {
      gustFrom = now
      gustAt = now + between(GUST.every)
    }
    const progress = (now - gustFrom) / GUST.ms
    return progress < 1 ? Math.sin(Math.PI * progress) * (GUST.push + GUST.stormPush * storm) : 0
  }

  // true when the bit has reached the ground in its season's own way and is gone from the air
  const landed = (bit: Bit) => {
    if (kind === 'monsoon' && bit.y >= bit.land) {
      rings.rain(bit.x, bit.land, palette.soft)
      return true
    }
    if (kind === 'winter' && drift.reached(bit.x, bit.y)) {
      drift.grow()
      return true
    }
    return kind === 'autumn' && pile.tryLand(bit)
  }

  const drawBit = (bit: Bit) => {
    ctx.fillStyle = ctx.strokeStyle = bit.c
    if (kind === 'winter') drawFlake(bit, squashOf(bit.depth, bit.sway))
    else if (kind === 'monsoon') drawRaindrop(ctx, bit.x, bit.y)
    else drawLeaf(ctx, kind === 'spring' ? 'petal' : 'leaf', bit, 0.35 + 0.65 * Math.abs(Math.cos(bit.sway * 1.7)))
  }

  let frame = 0
  let previous = performance.now()
  const draw = (now: number) => {
    const dt = Math.min(LONGEST_FRAME, (now - previous) / 1000)
    previous = now
    const storm = stormStrength(now)
    const awake = Math.round(count * (1 + storm))
    const speed = 1 + STORM_SPEED_UP * storm
    const wind = gust(now, storm)
    ctx.clearRect(0, 0, stage.width, stage.height)
    ctx.globalAlpha = palette.alpha
    bits.forEach((_, i) => {
      const asleep = i >= awake
      if (bits[i].park) {
        if (asleep) return
        // the storm wakes it
        bits[i] = fresh(i)
      }
      const bit = bits[i]
      moveBit(kind, bit, dt, speed, wind)
      if (pointer) pushAway(bit, pointer, dt)
      const offScreen = isOffScreen(bit, stage)
      if (landed(bit) || offScreen) {
        // a new one starts from the top in its place, or waits if the storm has passed
        bits[i] = { ...fresh(i), park: asleep }
        return
      }
      drawBit(bit)
    })
    thrown.draw(dt)
    pile.draw()
    if (kind === 'winter') drift.draw()
    rings.draw(dt)
    const flash = kind === 'monsoon' ? stormFlash(now) : 0
    if (flash > 0) {
      ctx.globalAlpha = flash
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, stage.width, stage.height)
    }
    ctx.globalAlpha = 1
    frame = requestAnimationFrame(draw)
  }

  // the loop only runs while the cover is on screen
  let shown = true
  const watcher = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === shown) return
    shown = entry.isIntersecting
    cancelAnimationFrame(frame)
    if (shown) {
      previous = performance.now()
      frame = requestAnimationFrame(draw)
    }
  })
  watcher.observe(canvas)
  frame = requestAnimationFrame(draw)

  return () => {
    cancelAnimationFrame(frame)
    watcher.disconnect()
    window.removeEventListener('resize', resize)
    host.removeEventListener('pointerdown', down)
    host.removeEventListener('pointermove', move)
    host.removeEventListener('pointerleave', leave)
    ctx.clearRect(0, 0, stage.width, stage.height)
  }
}
