// Autumn's own detail: some leaves stay on the ground and pile up at the bottom of the cover,
// until a quick sweep of the pointer scatters them.
import { drawLeaf } from './shapes'
import type { Stage } from './stage'
import type { Thrown } from './thrown'

type Lying = { x: number; y: number; r: number; spin: number; c: string }

const MOST_LEAVES = 36
const GROUND = 8 // a leaf this close to the bottom has landed
const STAYS = 0.3 // the chance that a landed leaf stays
const STACK = { within: 16, rise: 4 } // leaves close together lie on top of each other
const SQUASH = 0.55
const SWEEP = { low: 90, slowest: 300, reach: 80 } // how low, how fast and how wide a sweep must be
const KICK_GRAVITY = 520

export function createPile(stage: Stage) {
  const pile: Lying[] = []
  return {
    isEmpty: () => pile.length === 0,
    // a falling leaf may stay on the ground. It gives back true when it did.
    tryLand: (leaf: { x: number; y: number; r: number; c: string }) => {
      const landed = leaf.y >= stage.height - GROUND
      if (!landed || pile.length >= MOST_LEAVES || Math.random() >= STAYS) return false
      const near = pile.filter((lying) => Math.abs(lying.x - leaf.x) < STACK.within).length
      pile.push({
        x: leaf.x,
        y: stage.height - 5 - near * STACK.rise,
        r: leaf.r,
        spin: Math.PI / 2 + (Math.random() - 0.5) * 0.8,
        c: leaf.c,
      })
      return true
    },
    // A fast sweep low over the cover kicks the leaves near the pointer into the air.
    // x, y: where the pointer is. speed: how fast it moves sideways, in px a second.
    sweep: (x: number, y: number, speed: number): Thrown[] => {
      if (y < stage.height - SWEEP.low || Math.abs(speed) < SWEEP.slowest) return []
      const kicked: Thrown[] = []
      for (let k = pile.length - 1; k >= 0; k--) {
        const leaf = pile[k]
        if (Math.abs(leaf.x - x) > SWEEP.reach) continue
        pile.splice(k, 1)
        kicked.push({
          x: leaf.x,
          y: leaf.y,
          vx: speed * 0.35 + (Math.random() - 0.5) * 160,
          vy: -260 - Math.random() * 280,
          r: leaf.r,
          spin: leaf.spin,
          vs: (Math.random() - 0.5) * 10,
          c: leaf.c,
          g: KICK_GRAVITY,
        })
      }
      return kicked
    },
    draw: () => pile.forEach((leaf) => drawLeaf(stage.ctx, 'leaf', leaf, SQUASH)),
  }
}
