// Flipping the cover photo and the project cards. The flip state lives on the element itself
// (data-flipped), not in React state, because GSAP also turns cards back when they scroll away.
import gsap from 'gsap'
import { sound } from '../sound'
import { calm } from './motion'
import { feel } from './season'

// the monsoon squash: how flat the card gets, for how long, and how far into the flip it starts
const SQUASH = { scaleY: 0.965, seconds: 0.09, startsAt: 0.85 }
const UNFLIP_SECONDS = 0.7
// how long a card takes to follow its back when the commits arrive after the flip
const FOLLOW_SECONDS = 0.35

// The side facing away is made inert, so Tab skips its links and taps go through it.
// aria-pressed tells a screen reader which side is showing.
export function showSide(el: HTMLElement, back: boolean) {
  el.dataset.flipped = String(back)
  el.setAttribute('aria-pressed', String(back))
  el.querySelectorAll(':scope > .front').forEach((front) => {
    front.toggleAttribute('inert', back)
    if (back) front.classList.remove('lens-on')
  })
  el.querySelectorAll(':scope > .back').forEach((backSide) => backSide.toggleAttribute('inert', !back))
  // the cursor's "Flip" label would sit on top of the text while reading the back, so the back has none
  if (back && el.dataset.cursor) {
    el.dataset.cursorFront = el.dataset.cursor
    delete el.dataset.cursor
  }
  if (!back && el.dataset.cursorFront) el.dataset.cursor = el.dataset.cursorFront
}

// every flipper starts on its front. This runs in a layout effect, so before the first paint.
// I set inert by hand instead of React's inert prop, because the flip state lives on the element
// (GSAP turns cards back on scroll), not in React state.
export function prepFlippers(root: HTMLElement | null) {
  root?.querySelectorAll<HTMLElement>('.flipper').forEach((f) => showSide(f, f.dataset.flipped === 'true'))
}

// On phones a project card is as tall as the side it shows (styles/responsive.css), so a flip
// changes its height. The height glides from the old one to the new one instead of jumping.
// Where both sides are the same height this does nothing.
function glideHeight(el: HTMLElement, from: number, seconds: number) {
  // a glide that is still running has left its own height on the card, which would hide the new one
  gsap.killTweensOf(el, 'height')
  el.style.height = ''
  const to = el.offsetHeight
  if (calm || from === to) return
  gsap.fromTo(el, { height: from }, { height: to, duration: seconds, ease: 'power2.inOut', clearProps: 'height' })
}

// The commits of a card can arrive after it was flipped (a slow network), and they make the back
// taller. The card glides to the new height from the one it had, instead of jumping.
export const followContent = (el: HTMLElement, heightBefore: number) => glideHeight(el, heightBefore, FOLLOW_SECONDS)

export function flip(el: HTMLElement) {
  const toBack = el.dataset.flipped !== 'true'
  // each season flips a little differently (lib/season.ts)
  const { ease, duration, squash } = feel().flip
  const heightBefore = el.offsetHeight
  showSide(el, toBack)
  glideHeight(el, heightBefore, duration)
  sound.flip()
  gsap.to(el, { rotateY: toBack ? 180 : 0, duration: calm ? 0 : duration, ease, overwrite: 'auto' })
  // monsoon: a tiny squash as the card lands
  if (squash && !calm) {
    gsap.fromTo(
      el,
      { scaleY: 1 },
      {
        scaleY: SQUASH.scaleY,
        duration: SQUASH.seconds,
        delay: duration * SQUASH.startsAt,
        yoyo: true,
        repeat: 1,
        ease: 'power1.inOut',
      },
    )
  }
}

// turn a flipped card back to its front without a sound, used when it scrolls out of the way
export function unflip(el: Element | null | undefined) {
  if (!(el instanceof HTMLElement) || el.dataset.flipped !== 'true') return
  showSide(el, false)
  gsap.to(el, { rotateY: 0, duration: calm ? 0 : UNFLIP_SECONDS, ease: 'power3.inOut' })
}
