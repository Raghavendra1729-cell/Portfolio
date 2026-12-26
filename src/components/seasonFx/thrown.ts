// Petals (spring) and snowflakes (winter) thrown by a click, and leaves kicked out of the pile
// (autumn). Unlike the bits that fall on their own, these fly on a curve: they have a speed, gravity and a little air drag.
import { TURN, type Stage } from './stage'

// vx, vy: speed in px a second. vs: how fast it spins. g: its own gravity.
export type Thrown = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  spin: number
  vs: number
  c: string
  g: number
}

const MOST_PETALS = 80
const PETALS_PER_CLICK = 14
const PETAL_GRAVITY = 170
const AIR_DRAG = 0.8
const OFF_SCREEN = { below: 30, left: 40, right: 40 }

// drawOne draws one of them. gravity is how hard a clicked handful is pulled down.
export function createThrown(stage: Stage, drawOne: (one: Thrown) => void, gravity = PETAL_GRAVITY) {
  let flying: Thrown[] = []
  return {
    add: (one: Thrown) => flying.push(one),
    // a click on the cover throws a handful of petals or flakes out from that spot, a little upwards
    burst: (x: number, y: number, colours: string[]) => {
      if (flying.length >= MOST_PETALS) return
      for (let k = 0; k < PETALS_PER_CLICK; k++) {
        const angle = Math.random() * TURN
        const speed = 120 + Math.random() * 220
        flying.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 140,
          r: 5 + Math.random() * 6,
          spin: Math.random() * 6,
          vs: (Math.random() - 0.5) * 8,
          c: colours[k % colours.length],
          g: gravity,
        })
      }
    },
    // everything thrown falls with gravity and a little air drag
    draw: (dt: number) => {
      const { width: W, height: H } = stage
      flying = flying.filter((f) => {
        f.vy += f.g * dt
        f.vx *= 1 - AIR_DRAG * dt
        f.x += f.vx * dt
        f.y += f.vy * dt
        f.spin += f.vs * dt
        if (f.y > H + OFF_SCREEN.below || f.x < -OFF_SCREEN.left || f.x > W + OFF_SCREEN.right) return false
        drawOne(f)
        return true
      })
    },
  }
}
