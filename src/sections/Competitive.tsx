import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ExternalLink } from '../components/ExternalLink'
import { SectionHead } from '../components/SectionHead'
import type { CpSite } from '../data'
import { useRatings } from '../hooks/useRatings'
import { calm, countUp, onceAt, riseOnScroll } from '../lib/motion'
import { pressWord } from '../lib/pointer'

// the drawing is stretched to the row, so these are not pixels
const CHART = { width: 100, height: 40 }
// how much of the chart is left clear around the line, so the clip does not cut the dot
const HIDDEN = 'inset(-12px 100% -12px -12px)'
const SHOWN = 'inset(-12px -12px -12px -12px)'

// the one short fact under the name
function fact({ title, rating, max, solved, top }: CpSite) {
  const facts = [title]
  if (top) facts.push(`top ${Math.ceil(top)}%`)
  // a round number, so 1002 reads as 1000+
  if (solved >= 100) facts.push(`${Math.floor(solved / 100) * 100}+ solved`)
  if (!top && !solved) facts.push(rating >= max ? 'highest so far' : `highest ${max}`)
  return facts.filter(Boolean).join(', ')
}

// every contest's rating as one line, lowest at the bottom, with a dot where it is now
function History({ site, history }: { site: string; history: number[] }) {
  if (history.length < 2) return null
  const low = Math.min(...history)
  const range = Math.max(...history) - low || 1
  const height = (value: number) => CHART.height * (1 - (value - low) / range)
  const step = CHART.width / (history.length - 1)
  const points = history.map((value, i) => `${i * step},${height(value)}`).join(' ')
  const last = history[history.length - 1]
  const words = `${site} rating went from ${history[0]} to ${last} over ${history.length} contests`
  return (
    <span className="history" role="img" aria-label={words}>
      <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} preserveAspectRatio="none" aria-hidden="true">
        <polyline points={points} />
      </svg>
      <i style={{ top: `${(height(last) / CHART.height) * 100}%` }} />
    </span>
  )
}

function StandRow({ standing }: { standing: CpSite }) {
  const { site, rating, history, href } = standing
  const cells = (
    <>
      <span className="who">
        <b>{site}</b>
        <em>{fact(standing)}</em>
        {href && <u>Open profile</u>}
      </span>
      {rating > 0 && (
        <span className="n" data-to={rating}>
          {rating}
        </span>
      )}
      <History site={site} history={history} />
    </>
  )
  // a row without a profile link is not clickable
  if (!href) return <div className="stand">{cells}</div>
  return (
    <ExternalLink className="stand" href={href} data-cursor="Open">
      {cells}
    </ExternalLink>
  )
}

export function Competitive() {
  const ref = useRef<HTMLElement>(null)
  const standings = useRatings()
  // changes only when a live number is different from the one on the page
  const numbers = standings.map((s) => `${s.rating}:${s.history.length}`).join()

  useGSAP(
    () => {
      if (calm) return
      riseOnScroll('.stand', { y: 40, stagger: 0.08, trigger: '.stands', start: 'top 80%' })
      // each line draws itself from left to right when its own row arrives
      gsap.utils.toArray<HTMLElement>('.stand').forEach((row) => {
        const line = row.querySelector('.history')
        if (!line) return
        gsap.fromTo(
          line,
          { clipPath: HIDDEN },
          { clipPath: SHOWN, duration: 1.8, delay: 0.2, ease: 'power2.inOut', scrollTrigger: onceAt(row, 'top 85%') },
        )
      })
    },
    { scope: ref },
  )
  useGSAP(
    () => {
      if (calm) return
      gsap.utils.toArray<HTMLElement>('.stand .n').forEach((el, i) => {
        el.textContent = '0'
        countUp(el, { to: Number(el.dataset.to), duration: 1.5, delay: i * 0.09, trigger: '.stands', start: 'top 75%' })
      })
    },
    { scope: ref, dependencies: [numbers], revertOnUpdate: true },
  )

  return (
    <section className="numbers" id="cp" ref={ref}>
      <SectionHead title="Competitive programming">
        I practise regularly and take part in contests on these four sites. {pressWord} a row to open my profile on that
        site.
      </SectionHead>
      <div className="stands">
        {standings.map((standing) => (
          <StandRow key={standing.site} standing={standing} />
        ))}
      </div>
    </section>
  )
}
