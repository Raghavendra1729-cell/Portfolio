import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ExternalLink } from '../components/ExternalLink'
import { SectionHead } from '../components/SectionHead'
import { cp } from '../data'
import { calm, countUp, riseOnScroll } from '../lib/motion'
import { pressWord } from '../lib/pointer'

type Standing = (typeof cp)[number]

// a rating like "1850" counts up. "3 star" and "Pupil" are words, so they just show.
const isNumber = (text: string) => /^\d+$/.test(text)

function StandRow({ standing }: { standing: Standing }) {
  const { site, big, note, href } = standing
  const cells = (
    <>
      <b>{site}</b>
      <span className="n" data-to={isNumber(big) ? big : undefined}>
        {big}
      </span>
      <em>
        {note}
        {href && <u>Open profile</u>}
      </em>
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
  useGSAP(
    () => {
      if (calm) return
      gsap.utils.toArray<HTMLElement>('.stand .n[data-to]').forEach((el, i) => {
        el.textContent = '0'
        countUp(el, { to: Number(el.dataset.to), duration: 1.5, delay: i * 0.09, trigger: '.stands', start: 'top 75%' })
      })
      riseOnScroll('.stand', { y: 40, stagger: 0.08, trigger: '.stands', start: 'top 80%' })
    },
    { scope: ref },
  )

  return (
    <section className="numbers" id="cp" ref={ref}>
      <SectionHead title="Competitive programming">
        More than 1000 problems solved, at least one every day for a year. {pressWord} a row to open my profile on that
        site.
      </SectionHead>
      <div className="stands">
        {cp.map((standing) => (
          <StandRow key={standing.site} standing={standing} />
        ))}
      </div>
    </section>
  )
}
