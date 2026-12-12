import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { calm } from './motion'

// how far under the nav bar a section stops when the page scrolls to it
const NAV_OFFSET = -70
const SCROLL_SECONDS = 1.4
// the space left under a part that a section wants seen whole (see extraToShowWhole)
const LAND_GAP = 8

let lenis: Lenis | null = null

export function startScroll() {
  if (calm) return () => {}
  lenis = new Lenis({ lerp: 0.09 })
  lenis.on('scroll', ScrollTrigger.update)
  const raf = (t: number) => lenis?.raf(t * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(raf)
    lenis?.destroy()
    lenis = null
  }
}

// A section can mark a part that should be seen whole after a jump: it runs from the element with
// data-land="from" to the one with data-land="to". Skills does, for its panel and keyboard.
// This gives how much further than the usual stop the page has to go so that part's bottom edge is
// on screen. It is 0 when the part is already in view, or too tall to fit under the nav bar.
function extraToShowWhole(section: HTMLElement) {
  const from = section.querySelector("[data-land='from']")
  const to = section.querySelector("[data-land='to']")
  if (!from || !to) return 0
  const partHeight = to.getBoundingClientRect().bottom - from.getBoundingClientRect().top
  const room = window.innerHeight + NAV_OFFSET - LAND_GAP
  if (partHeight > room) return 0
  // where the part's bottom edge is once the section top sits under the nav bar
  const bottomAfterUsualStop = to.getBoundingClientRect().bottom - section.getBoundingClientRect().top - NAV_OFFSET
  return Math.max(0, bottomAfterUsualStop + LAND_GAP - window.innerHeight)
}

export function go(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const extra = extraToShowWhole(el)
  if (lenis) lenis.scrollTo(el, { duration: SCROLL_SECONDS, offset: id === 'top' ? 0 : NAV_OFFSET + extra })
  else if (extra) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + NAV_OFFSET + extra)
  else el.scrollIntoView()
}

// how long the end of the page is held on screen after the look changed there
const HOLD_MS = 1000

function toBottom() {
  const bottom = document.documentElement.scrollHeight - window.innerHeight
  if (Math.abs(window.scrollY - bottom) < 1) return
  if (lenis) {
    lenis.resize()
    lenis.scrollTo(bottom, { immediate: true, force: true })
  } else window.scrollTo(0, bottom)
}

// A new look makes the page a little taller or shorter (up to about 90px), because its headings
// wrap differently and its giant lines are a different height. When the look changes at the end
// of the page, this keeps the end on screen while the new look settles, and tells Lenis, so
// nothing jumps and Lenis does not pull the page back to where it thought it was.
export function stayAtBottom() {
  toBottom()
  const watcher = new ResizeObserver(toBottom)
  watcher.observe(document.body)
  window.setTimeout(() => watcher.disconnect(), HOLD_MS)
}
