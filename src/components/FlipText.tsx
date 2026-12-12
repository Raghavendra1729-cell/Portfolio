import { useRef, type ElementType } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { calm, onceAt } from '../lib/motion'
import { feel, seasonOnPage } from '../lib/season'

// how far up the screen a heading is when its letters start to flip in
export const HEADING_SEEN = 'top 82%'

type FlipTextProps = { text: string; as?: ElementType; className?: string }

/* Section heading whose letters flip up into place.
   Each word is wrapped, so a heading cannot break in the middle of a word. */
export function FlipText({ text, as: Tag = 'h2', className = '' }: FlipTextProps) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const heading = ref.current
      if (calm || !heading) return
      // the ease comes from the season: a bounce in spring, still in winter, quick in monsoon
      const { duration, stagger, ease } = feel().head
      const whenSeen = onceAt(heading, HEADING_SEEN)
      gsap.fromTo(
        heading.querySelectorAll('.ch'),
        { rotateX: -92, opacity: 0 },
        { rotateX: 0, opacity: 1, duration, stagger, ease, scrollTrigger: whenSeen },
      )
      // autumn: the whole heading swings a little and settles at its slight tilt (--h-rot)
      if (seasonOnPage() === 'autumn') {
        gsap.fromTo(
          heading,
          { rotation: 3.5 },
          { rotation: 0, duration: 1.8, ease: 'power2.out', scrollTrigger: { ...whenSeen } },
        )
      }
    },
    { scope: ref },
  )
  return (
    <Tag ref={ref} className={`flip-text ${className}`} aria-label={text}>
      {text.split(' ').map((word, w) => (
        <span className="w" key={w} aria-hidden="true">
          {[...word].map((letter, l) => (
            <span className="ch" key={l}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  )
}
