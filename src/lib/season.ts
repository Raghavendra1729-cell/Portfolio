// The look this visit opens in, and how each look moves. App puts the look on <html data-season="...">, and the pieces that
// animate with GSAP look it up here when they run. The look of the type is in styles/seasons.css.
import { choiceOf, DEFAULT_LOOK, drawLook, isLook, type Look } from '../data'
import { saved } from './storage'

// The look for this visit: the one the visitor picked, or winter. With "Surprise me" on it is a random
// one, never the one that was on screen last time (pf2-look, kept by useSettings). Worked out once per
// page load, outside React, so Strict Mode cannot draw twice.
export const visitLook: Look = (() => {
  try {
    const choice = choiceOf(saved('season'))
    if (isLook(choice)) return choice
    return choice === 'random' ? drawLook(saved('look')) : DEFAULT_LOOK
  } catch {
    return DEFAULT_LOOK
  }
})()

type Feel = {
  flip: { ease: string; duration: number; squash?: boolean } // project cards and the cover photo
  head: { ease: string; duration: number; stagger: number } // section headings flipping up into place
  ribbon: number // ribbon speed, 1 is the normal speed
}

const FEEL: Record<string, Feel> = {
  // clean, no overshoot, slow heavy ribbons
  winter: {
    flip: { ease: 'power2.inOut', duration: 0.9 },
    head: { ease: 'power3.out', duration: 1, stagger: 0.04 },
    ribbon: 0.6,
  },
  // a slight overshoot and a small bounce
  spring: {
    flip: { ease: 'back.out(1.5)', duration: 0.95 },
    head: { ease: 'back.out(2.6)', duration: 0.95, stagger: 0.035 },
    ribbon: 1,
  },
  // quick, with a tiny squash when the card lands, fast ribbons
  monsoon: {
    flip: { ease: 'power3.inOut', duration: 0.5, squash: true },
    head: { ease: 'power4.out', duration: 0.6, stagger: 0.022 },
    ribbon: 1.7,
  },
  // a soft settle
  autumn: {
    flip: { ease: 'back.out(0.9)', duration: 1.25 },
    head: { ease: 'power2.out', duration: 1.3, stagger: 0.05 },
    ribbon: 0.85,
  },
}
const PLAIN: Feel = {
  flip: { ease: 'power3.inOut', duration: 0.95 },
  head: { ease: 'back.out(1.6)', duration: 0.9, stagger: 0.035 },
  ribbon: 1,
}

// the look that is on <html> right now ('none' for "Nothing falling")
export const seasonOnPage = () => document.documentElement.dataset.season ?? ''

export const feel = (): Feel => FEEL[seasonOnPage()] ?? PLAIN
