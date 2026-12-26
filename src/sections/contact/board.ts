// The greeting under "Say": a row of flap tiles like a station departure board. The tiles drop in,
// then flip through a few ways of saying hello once and rest on "hello".
import gsap from 'gsap'
import { sound } from '../../sound'

const WORDS = ['hello', 'namaste', 'vanakkam', 'hola', 'bonjour', 'ciao']
export const FIRST_WORD = WORDS[0]
// one tile for each letter of the longest word
export const SLOTS = Math.max(...WORDS.map((word) => word.length))

const HOLD_SECONDS = 2.4 // from one word to the next
const FLIP = { seconds: 0.65, stagger: 0.07 }
const DROP = { seconds: 0.6, stagger: 0.09, kick: 16 }
const PUSH = { x: 18, angle: 6, lift: -18, tip: 16 } // how the tiles move away from the pointer
const SHOWN = 0.3 // this much of the board has to be on screen for it to run

const part = (el: Element, selector: string) => el.querySelector<HTMLElement>(selector)!

// Turns one tile over to a new letter. The new letter is on the back of the flap, and when the
// turn ends the front takes it over and the flap is put back, so the next turn starts clean.
function flipTo(slot: HTMLElement, letter: string, delay = 0) {
  const flap = part(slot, '.flap')
  const front = part(slot, '.front b')
  const settle = () => {
    front.textContent = slot.dataset.letter ?? ''
    gsap.set(flap, { rotationX: 0 })
  }
  gsap.killTweensOf(flap)
  settle()
  slot.dataset.letter = letter
  part(slot, '.back b').textContent = letter
  gsap.to(flap, { rotationX: -180, duration: FLIP.seconds, delay, ease: 'back.out(1.2)', onComplete: settle })
}

// tiles that the word does not need are squeezed out, so the row always fills the width
function showWord(slots: HTMLElement[], word: string) {
  slots.forEach((slot, i) => {
    const letter = word[i]
    gsap.to(slot, { '--grow': letter ? 1 : 0, duration: 0.8, ease: 'power3.inOut', overwrite: true })
    if (letter) flipTo(slot, letter, i * FLIP.stagger)
  })
}

// "Say" rises, the tiles fall with weight, squash as they land and wobble to a stop
function addEntrance(timeline: gsap.core.Timeline, say: Element[], tiles: HTMLElement[]) {
  timeline.fromTo(say, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.07, ease: 'power4.out' }, 0)
  tiles.forEach((tile, i) => {
    const kick = i % 2 ? DROP.kick : -DROP.kick
    const start = i * DROP.stagger
    const landed = start + DROP.seconds
    timeline
      .fromTo(
        tile,
        { y: () => -window.innerHeight, rotation: kick },
        { y: 0, rotation: -kick * 0.3, duration: DROP.seconds, ease: 'power3.in' },
        start,
      )
      .to(tile, { scaleY: 0.86, scaleX: 1.06, duration: 0.09, yoyo: true, repeat: 1 }, landed)
      .to(tile, { rotation: 0, duration: 1, ease: 'elastic.out(1.2, 0.35)' }, landed)
  })
}

// the tile under the pointer lifts and tips, and the ones near it lean away
function leanFromPointer(row: HTMLElement, slots: HTMLElement[]) {
  const movers = slots.map((slot) => {
    const lean = part(slot, '.lean')
    const to = (property: string) => gsap.quickTo(lean, property, { duration: 0.45, ease: 'power3' })
    return { slot, x: to('x'), y: to('y'), angle: to('rotation') }
  })
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const pointer = e.clientX - row.getBoundingClientRect().left
    movers.forEach(({ slot, x, y, angle }) => {
      const width = slot.offsetWidth || 1
      const away = (slot.offsetLeft + width / 2 - pointer) / width // in tile widths
      const under = Math.abs(away) < 0.5
      const push = under ? 0 : Math.sign(away) * Math.exp(0.5 - Math.abs(away))
      x(push * PUSH.x)
      y(under ? PUSH.lift : 0)
      angle(under ? -away * PUSH.tip : push * PUSH.angle)
    })
  }
  const rest = () =>
    movers.forEach(({ x, y, angle }) => {
      x(0)
      y(0)
      angle(0)
    })
  const enter = (e: PointerEvent) => {
    const slot = e.currentTarget as HTMLElement
    if (e.pointerType !== 'mouse' || gsap.isTweening(part(slot, '.flap'))) return
    flipTo(slot, slot.dataset.letter ?? '')
    sound.flip()
  }
  row.addEventListener('pointermove', move)
  row.addEventListener('pointerleave', rest)
  slots.forEach((slot) => slot.addEventListener('pointerenter', enter))
  return () => {
    row.removeEventListener('pointermove', move)
    row.removeEventListener('pointerleave', rest)
    slots.forEach((slot) => slot.removeEventListener('pointerenter', enter))
  }
}

// back to the still "hello" that React drew
function reset(slots: HTMLElement[]) {
  slots.forEach((slot, i) => {
    const letter = FIRST_WORD[i] ?? ''
    const moving = slot.querySelectorAll('.drop, .lean, .flap')
    gsap.killTweensOf([slot, ...moving])
    gsap.set(moving, { clearProps: 'transform' })
    slot.style.setProperty('--grow', letter ? '1' : '0')
    slot.dataset.letter = letter
    part(slot, '.front b').textContent = part(slot, '.back b').textContent = letter
  })
}

// It gives back the function that stops everything.
export function startBoard(root: HTMLElement) {
  const row = part(root, '.board')
  const slots = [...row.querySelectorAll<HTMLElement>('.slot')]
  const say = [...root.querySelectorAll('.say-word span')]

  const timeline = gsap.timeline({ paused: true })
  addEntrance(
    timeline,
    say,
    slots.slice(0, FIRST_WORD.length).map((slot) => part(slot, '.drop')),
  )
  const round = [...WORDS.slice(1), FIRST_WORD]
  round.forEach((word, i) => timeline.call(showWord, [slots, word], (i + 1) * HOLD_SECONDS))

  // runs only while it can be seen: on screen, and the tab in front
  let onScreen = false
  const run = () => timeline.paused(!onScreen || document.hidden)
  const watcher = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting && entry.intersectionRatio >= SHOWN
      run()
    },
    { threshold: [0, SHOWN] },
  )
  watcher.observe(row)
  document.addEventListener('visibilitychange', run)
  const stopLeaning = leanFromPointer(row, slots)

  return () => {
    watcher.disconnect()
    document.removeEventListener('visibilitychange', run)
    stopLeaning()
    timeline.kill()
    gsap.set(say, { clearProps: 'transform' })
    reset(slots)
  }
}
