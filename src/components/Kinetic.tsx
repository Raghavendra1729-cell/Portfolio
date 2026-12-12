import { useEffect, useRef, type ElementType } from 'react'
import { startKinetic } from '../lib/kinetic'

// a space is drawn as a non-breaking space, because a plain one inside its own inline-block has no width
const NBSP = '\u00a0'

type KineticProps = {
  text: string
  as?: ElementType
  className?: string
  // the tallest the letters may get, as a share of the screen height. 0 means no limit.
  cap?: number
  // anything else goes on the element itself (href, aria-hidden)
  [attribute: string]: unknown
}

/* A word that fills the width and stretches under the cursor */
export function Kinetic({ text, as: Tag = 'div', className = '', cap = 0, ...rest }: KineticProps) {
  const ref = useRef<HTMLElement>(null)
  // text is listed because new text means new letters, and the line has to be fitted to them
  useEffect(() => {
    if (ref.current) return startKinetic(ref.current, cap)
  }, [text, cap])
  return (
    <Tag ref={ref} className={`giant ${className}`} aria-label={text} {...rest}>
      {[...text].map((letter, i) => (
        <span key={i} aria-hidden="true" className={letter === ' ' ? 'sp' : undefined}>
          {letter === ' ' ? NBSP : letter}
        </span>
      ))}
    </Tag>
  )
}
