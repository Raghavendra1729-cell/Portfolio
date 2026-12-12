import { useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { calm, onceAt } from '../lib/motion'
import { FlipText, HEADING_SEEN } from './FlipText'

// the intro waits this long after the heading starts to flip in, then takes this long to fade up
const INTRO = { delay: 0.3, seconds: 0.7, rise: 18 }

type SectionHeadProps = { title: string; children?: ReactNode }

/* The top of a section: the big heading, and a short intro on its right.
   The intro arrives just after the heading, so it is never on screen next to an empty space. */
export function SectionHead({ title, children }: SectionHeadProps) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const heading = ref.current?.querySelector('.flip-text')
      const intro = ref.current?.querySelector('p')
      if (calm || !heading || !intro) return
      // the same trigger as the heading's own letters (FlipText), so the two cannot come apart.
      // GSAP hides the intro, not the CSS, so without the animation it is simply there.
      gsap.fromTo(
        intro,
        { opacity: 0, y: INTRO.rise },
        {
          opacity: 1,
          y: 0,
          delay: INTRO.delay,
          duration: INTRO.seconds,
          ease: 'power3.out',
          scrollTrigger: onceAt(heading, HEADING_SEEN),
        },
      )
    },
    { scope: ref },
  )
  return (
    <div className="sec-head" ref={ref}>
      <FlipText text={title} />
      {children && <p>{children}</p>}
    </div>
  )
}
