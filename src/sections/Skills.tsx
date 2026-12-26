import { useMemo, useRef, type MouseEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ExternalLink } from '../components/ExternalLink'
import { SectionHead } from '../components/SectionHead'
import { profile, skillRows } from '../data'
import { useSkillKeyboard } from '../hooks/useSkillKeyboard'
import { boardKeys, rippleDistance, rippleStrength } from '../lib/keyboard'
import { calm, onceAt } from '../lib/motion'
import { coarse } from '../lib/pointer'
import { go } from '../lib/scroll'
import type { CssVars } from '../lib/theme'
import { SkillKey } from './skills/SkillKey'

// the rows whose free space at the end holds an extra key
const HIRE_ME_ROW = 2
const RESUME_ROW = 3

const HOW_TO = coarse ? 'Tap a key.' : 'Point at a key, click it, or type on your own keyboard.'

const toContact = (e: MouseEvent) => {
  e.preventDefault()
  go('contact')
}

/* A keyboard where every key is something I work with */
export function Skills() {
  const ref = useRef<HTMLElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const lastPointer = useRef('mouse')
  const keys = useMemo(boardKeys, [])
  const spaceBar = keys.length - 1
  const { active, down, hit, press, setActive } = useSkillKeyboard(keys, board)

  useGSAP(
    () => {
      if (calm) return
      // only the caps drop in, the buttons (the hit areas) never move
      gsap.fromTo(
        '.kb .cap',
        { y: -120, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: { each: 0.018, from: 'random' },
          ease: 'bounce.out',
          clearProps: 'transform,opacity',
          scrollTrigger: onceAt('.kb', 'top 82%'),
        },
      )
    },
    { scope: ref },
  )

  const shown = keys[active]
  // there are two copies of each press animation (w0 and w1). Swapping the class restarts it.
  const wave = `w${hit.n % 2}`

  // how far a key is from the last pressed one, in key widths, for the ripple
  const ripple = (i: number): CssVars | undefined => {
    if (hit.i < 0 || i === hit.i) return undefined
    const distance = rippleDistance(keys[i], keys[hit.i])
    if (distance === null) return undefined
    return { '--d': distance.toFixed(2), '--a': rippleStrength(distance).toFixed(2) }
  }
  // the classes of a key: the one showing (on), its row mates (kin), pressed (down), and the ripple
  const stateOf = (i: number, rippling: boolean) => {
    const lit = active === i ? 'on' : keys[i].row === shown.row ? 'kin' : ''
    const pressed = down === i ? 'down' : ''
    const rippled = hit.i === i ? `hit ${wave}` : rippling ? wave : ''
    return `${lit} ${pressed} ${rippled}`
  }
  const renderKey = (i: number, wide = false) => {
    const rippleStyle = ripple(i)
    return (
      <SkillKey
        key={keys[i].name}
        skill={keys[i]}
        wide={wide}
        state={stateOf(i, rippleStyle !== undefined)}
        ripple={rippleStyle}
        lastPointer={lastPointer}
        show={() => setActive(i)}
        press={(withSound) => press(i, withSound)}
      />
    )
  }

  return (
    <section className="skills" id="skills" ref={ref}>
      <SectionHead title="Skills">
        {HOW_TO} Each row is one kind of work, and every key is something I have used in a project or a course.
      </SectionHead>
      {/* a jump to this section lands so that everything from here to the keyboard is on screen (lib/scroll.ts) */}
      <div className="skill-top" data-land="from">
        <div className="skill-now">
          <span>{shown.group}</span>
          {/* Every skill is also drawn here, invisible, in the same spot. The panel takes the height of
              the tallest one, so it never changes size and never pushes the keyboard under the mouse. */}
          <div className="skill-text">
            <div className="skill-live" aria-live="polite">
              <h3 key={active}>{shown.name}</h3>
              <p>{shown.note}</p>
            </div>
            {keys.map((key) => (
              <div className="skill-ghost" key={key.name}>
                <h3>{key.name}</h3>
                <p>{key.note}</p>
              </div>
            ))}
          </div>
        </div>
        <ul className="groups" aria-hidden="true">
          {skillRows.map((row, r) => (
            <li key={row.group} className={shown.row === r ? 'on' : ''}>
              <i />
              {row.group}
              <em>{row.keys.length}</em>
            </li>
          ))}
        </ul>
      </div>
      <div className="kb-wrap">
        <div className="kb" ref={board} data-land="to">
          {skillRows.map((row, r) => (
            <div className="kb-row" key={row.group}>
              {keys.map((key, i) => key.row === r && i !== spaceBar && renderKey(i))}
              {r === HIRE_ME_ROW && (
                <a className="key filler" href="#contact" onClick={toContact}>
                  <span className="cap">
                    <b>Hire me</b>
                  </span>
                </a>
              )}
              {r === RESUME_ROW && (
                <ExternalLink className="key filler" href={profile.resume}>
                  <span className="cap">
                    <b>Resume</b>
                  </span>
                </ExternalLink>
              )}
            </div>
          ))}
          <div className="kb-row last">{renderKey(spaceBar, true)}</div>
        </div>
      </div>
    </section>
  )
}
