import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { calm, onceAt } from '../lib/motion'
import { feel } from '../lib/season'

const LOOP_SECONDS = 34 // one full pass of the words at normal speed
// Scrolling speeds the ribbons up: every 260 px a second of scroll adds one more time the base
// speed, up to 7 times. On each frame the extra speed shrinks a little, so it dies away by itself.
const BOOST = { perSpeed: 260, most: 7, fade: 0.93 }

type RibbonsProps = { a: string[]; b: string[] }

/* Two bands of moving words that cross each other. They speed up while the page scrolls. */
export function Ribbons({ a, b }: RibbonsProps) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const ribbons = ref.current
      if (calm || !ribbons) return
      // the first band runs to the left and the second to the right
      const tracks = gsap.utils.toArray<HTMLElement>('.track', ribbons)
      const loops = tracks.map((track, i) =>
        gsap.fromTo(
          track,
          { xPercent: i ? -50 : 0 },
          { xPercent: i ? 0 : -50, duration: LOOP_SECONDS, ease: 'none', repeat: -1 },
        ),
      )
      let boost = 0
      const watcher = ScrollTrigger.create({
        trigger: ribbons,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          boost = Math.max(boost, Math.min(BOOST.most, Math.abs(self.getVelocity()) / BOOST.perSpeed))
        },
      })
      // the season sets the base speed (winter slow and heavy, monsoon fast), scrolling adds to it
      const tick = () => {
        boost *= BOOST.fade
        const base = feel().ribbon
        loops.forEach((loop) => loop.timeScale(base * (1 + boost)))
      }
      gsap.ticker.add(tick)
      gsap.fromTo(
        ribbons.querySelectorAll('.ribbon'),
        { scaleX: 0 },
        { scaleX: 1, duration: 1.2, stagger: 0.15, ease: 'power4.out', scrollTrigger: onceAt(ribbons, 'top 92%') },
      )
      return () => {
        gsap.ticker.remove(tick)
        watcher.kill()
      }
    },
    { scope: ref },
  )
  return (
    <div className="ribbons" ref={ref} aria-hidden="true">
      {[a, b].map((words, band) => (
        <div className={`ribbon r${band}`} key={band}>
          <div className="track">
            {/* the words twice in each half, and two halves, so the loop never shows a gap */}
            {[0, 1].map((half) => (
              <div key={half}>
                {[...words, ...words].map((word, i) => (
                  <span key={i}>
                    {word}
                    <i />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
