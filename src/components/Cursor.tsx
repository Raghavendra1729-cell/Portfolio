import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { calm } from '../lib/motion'

const FOLLOW = { duration: 0.35, ease: 'power3' }

/* The dot that follows the mouse. Over a link it becomes a ring, and over anything with
   data-cursor it grows and shows that word (the "Flip" on a project card). */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState('')
  useEffect(() => {
    const el = ref.current
    if (calm || !el || !window.matchMedia('(pointer: fine)').matches) return
    const x = gsap.quickTo(el, 'x', FOLLOW)
    const y = gsap.quickTo(el, 'y', FOLLOW)
    // the label and shape come from whatever is under the pointer
    const read = (target: Element | null) => {
      const labelled = target?.closest?.<HTMLElement>('[data-cursor]')
      const link = target?.closest?.('a,button')
      setLabel(link ? '' : (labelled?.dataset.cursor ?? ''))
      el.dataset.mode = link ? 'link' : labelled ? 'label' : ''
    }
    // the last known pointer spot. -1 means the pointer has not moved yet.
    let pointerX = -1
    let pointerY = -1
    let frame = 0
    const move = (e: PointerEvent) => {
      pointerX = e.clientX
      pointerY = e.clientY
      el.style.opacity = '1'
      x(pointerX)
      y(pointerY)
      read(e.target as Element)
    }
    // the page can scroll under a still mouse, so on scroll I look again at what is under the last
    // known pointer spot. Once per frame is enough.
    const scroll = () => {
      if (frame || pointerX < 0) return
      frame = requestAnimationFrame(() => {
        frame = 0
        read(document.elementFromPoint(pointerX, pointerY))
      })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', scroll)
    }
  }, [])
  return (
    <div className="cursor" ref={ref} aria-hidden="true">
      <i>{label}</i>
    </div>
  )
}
