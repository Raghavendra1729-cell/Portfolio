// What every animated piece shares: the reduced-motion switch and the GSAP calls that repeat
// from section to section.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// true when the visitor asked their system for less motion. Nothing animates then.
export const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Trigger = gsap.DOMTarget

// a scroll trigger that fires once, when the trigger element reaches this point of the screen
export const onceAt = (trigger: Trigger, start: string) => ({ trigger, start, once: true })

type RiseOptions = { y: number; stagger: number; trigger: Trigger; start: string }

// things fade in and move up into place when they scroll into view
export function riseOnScroll(targets: gsap.TweenTarget, { y, stagger, trigger, start }: RiseOptions) {
  gsap.fromTo(
    targets,
    { opacity: 0, y },
    { opacity: 1, y: 0, duration: 0.8, stagger, ease: 'power3.out', scrollTrigger: onceAt(trigger, start) },
  )
}

type CountOptions = { to: number; duration: number; delay: number; trigger: Trigger; start: string }

// a number that counts up from zero when it scrolls into view
export function countUp(el: HTMLElement, { to, duration, delay, trigger, start }: CountOptions) {
  const counter = { value: 0 }
  gsap.to(counter, {
    value: to,
    duration,
    delay,
    ease: 'power3.out',
    onUpdate: () => {
      el.textContent = String(Math.round(counter.value))
    },
    scrollTrigger: onceAt(trigger, start),
  })
}
