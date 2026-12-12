// The bits that fall on their own: snowflakes, petals, raindrops and leaves.
import type { Season } from '../../data'
import { between, pick } from '../../lib/random'
import { TURN, type Stage } from './stage'

// r: size. v: falling speed in px a second. sway and spin are angles, vs is how fast it spins.
// land: where a raindrop hits the ground (Infinity for one that falls off the bottom).
// park: a bit that waits off screen until a storm wakes it. Parked ones are not drawn.
export type Bit = {
  x: number
  y: number
  r: number
  v: number
  sway: number
  spin: number
  vs: number
  c: string
  land: number
  park: boolean
}

// how many fall, and the smallest and the spread of their size and speed
type Fall = { count: number; size: [number, number]; speed: [number, number]; swing: number }
const LEAFY: Fall = { count: 24, size: [6, 8], speed: [45, 70], swing: 42 }
export const FALL: Record<Season, Fall> = {
  winter: { count: 60, size: [1.2, 3], speed: [30, 60], swing: 18 },
  spring: LEAFY,
  monsoon: { count: 80, size: [6, 8], speed: [900, 500], swing: 0 },
  autumn: LEAFY,
}

const STARTS_ABOVE = -20
// about a third of the raindrops land on the ground near the bottom and leave a ring there
const RAIN_LANDS = { chance: 0.35, from: 0.86, spread: 0.13 }
const RAIN_SLANT = 0.18 // rain falls a little to the left
const RAIN_STARTS_RIGHT = 200 // so new drops also start right of the cover and blow into it
const SWAY_SPEED = 1.3
const OFF_SCREEN = { below: 30, left: 40, right: 80 }

// the first bits start anywhere on the cover, later ones come in from the top
export function makeBit(kind: Season, stage: Stage, colours: string[], fromTop: boolean): Bit {
  const { width: W, height: H } = stage
  const rain = kind === 'monsoon'
  return {
    x: Math.random() * (fromTop && rain ? W + RAIN_STARTS_RIGHT : W),
    y: fromTop ? STARTS_ABOVE : Math.random() * H,
    r: between(FALL[kind].size),
    v: between(FALL[kind].speed),
    sway: Math.random() * TURN,
    spin: Math.random() * TURN,
    vs: (Math.random() - 0.5) * 3,
    c: pick(colours),
    land:
      rain && Math.random() < RAIN_LANDS.chance ? H * (RAIN_LANDS.from + Math.random() * RAIN_LANDS.spread) : Infinity,
    park: false,
  }
}

// moves a bit on by dt seconds. speed is 1 normally and more in a storm, wind is the spring gust.
export function moveBit(kind: Season, bit: Bit, dt: number, speed: number, wind: number) {
  bit.y += bit.v * dt * speed
  bit.sway += dt * SWAY_SPEED
  bit.spin += bit.vs * dt
  if (kind === 'monsoon') bit.x -= bit.v * RAIN_SLANT * dt * speed
  // light bits (small r) are carried less by the wind than big ones
  else bit.x += Math.sin(bit.sway) * FALL[kind].swing * dt + wind * dt * (0.5 + bit.r / 14)
}

export const isOffScreen = (bit: Bit, stage: Stage) =>
  bit.y > stage.height + OFF_SCREEN.below || bit.x < -OFF_SCREEN.left || bit.x > stage.width + OFF_SCREEN.right
