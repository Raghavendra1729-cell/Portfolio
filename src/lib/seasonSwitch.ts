// Switching look: the new one grows in as a circle from a point on the screen (a view transition).
// The point is the chip or button that was clicked, or the bottom of the screen when the page
// moves on by itself at its end.
import { calm } from './motion'

const GROW_MS = 800
const GROW_EASING = 'cubic-bezier(0.7, 0, 0.2, 1)'

export type Point = { x: number; y: number }

export const centreOf = (el: HTMLElement): Point => {
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
export const bottomCentre = (): Point => ({ x: innerWidth / 2, y: innerHeight })

// Without view transitions, or with reduced motion, the look just switches.
export const canGrowIn = () => !calm && typeof document.startViewTransition === 'function'

// `update` must change the page before it returns (App wraps its state change in flushSync), or
// the browser takes its "new" picture too early. html.season-switch turns off all CSS transitions
// for that moment, or the picture is taken halfway through the 0.6 s colour fade.
export function growInFrom({ x, y }: Point, update: () => void) {
  // far enough to reach the corner of the screen that is furthest from the point
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const root = document.documentElement
  root.classList.add('season-switch')
  const transition = document.startViewTransition(update)
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: GROW_MS, easing: GROW_EASING, pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {})
  transition.finished.finally(() => root.classList.remove('season-switch'))
}
