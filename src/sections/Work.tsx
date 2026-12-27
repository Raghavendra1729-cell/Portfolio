import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { RowLink } from '../components/RowLink'
import { SectionHead } from '../components/SectionHead'
import { moreProjects, profile, projects } from '../data'
import { flip, prepFlippers, unflip } from '../lib/flip'
import { calm } from '../lib/motion'
import { pressWord } from '../lib/pointer'
import { ProjectCard } from './work/ProjectCard'

const SCRUB = 0.4 // seconds the cards take to catch up with the scroll
const COVERED = 'top 45%' // the next card is this far up the screen when it covers the one before
const REMEASURE_AFTER = 0.25 // seconds without a change in height before the page is measured again

// The cards only stack (sticky) on big screens. On phones they follow each other down the page.
const stacks = (item: HTMLElement) => getComputedStyle(item).position === 'sticky'

// On phones a flipped card grows to fit its back, and it grows again when its commits arrive.
// That moves everything under it, so ScrollTrigger has to measure the page again.
function remeasureWhenResized(stack: HTMLElement) {
  const remeasure = gsap.delayedCall(REMEASURE_AFTER, () => ScrollTrigger.refresh(true)).pause()
  const watcher = new ResizeObserver(() => remeasure.restart(true))
  watcher.observe(stack)
  return () => {
    watcher.disconnect()
    remeasure.kill()
  }
}

// Each card tips up into place as it arrives, shrinks a little while the next one slides over it,
// and turns back to its front once it is covered.
function stackCards(section: HTMLElement) {
  const items = gsap.utils.toArray<HTMLElement>('.stack-item')
  items.forEach((item, i) => {
    const card = item.querySelector('.scaler')
    gsap.fromTo(
      card,
      { rotateX: 38, y: 140 },
      {
        rotateX: 0,
        y: 0,
        ease: 'none',
        scrollTrigger: { trigger: item, start: 'top bottom', end: 'top 22%', scrub: SCRUB },
      },
    )
    const nextCard = items[i + 1]
    // the last card is covered by the "More on GitHub" list instead of a card
    const next = nextCard ?? section.querySelector('.more')
    // once the next card covers this one, turn it back so it is not left showing its back.
    // Not on phones: nothing covers a card there, and a card that shrinks would pull the page up.
    if (next) {
      const turnBack = () => stacks(item) && unflip(item.querySelector('.flipper'))
      ScrollTrigger.create({ trigger: next, start: COVERED, onEnter: turnBack })
    }
    if (nextCard) {
      gsap.to(card, {
        scale: 0.93,
        ease: 'none',
        scrollTrigger: { trigger: nextCard, start: 'top 85%', end: 'top 14%', scrub: SCRUB },
      })
    }
  })
}

export function Work() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (calm || !ref.current) return
      stackCards(ref.current)
      const stack = ref.current.querySelector<HTMLElement>('.stack')
      if (stack) return remeasureWhenResized(stack)
    },
    { scope: ref },
  )
  useLayoutEffect(() => prepFlippers(ref.current), [])

  return (
    <section className="work" id="work" ref={ref}>
      <SectionHead title="Selected work">
        Three projects I learned the most from. {pressWord} a card to flip it and read how it works.
      </SectionHead>
      <div className="stack">
        {projects.map((project, i) => (
          <ProjectCard key={project.id} project={project} index={i} turn={flip} />
        ))}
      </div>
      <div className="more">
        <h3>More on GitHub</h3>
        <div className="prs">
          {moreProjects.map((more) => (
            <RowLink key={more.title} href={more.href} title={more.title} note={more.line} end={more.stack} />
          ))}
          <RowLink
            href={profile.github + '?tab=repositories'}
            title="Everything else"
            note="All my public repositories"
            end="GitHub"
          />
        </div>
      </div>
    </section>
  )
}
