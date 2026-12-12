import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react'
import { ExternalLink } from '../../components/ExternalLink'
import type { Project } from '../../data'
import { useNear } from '../../hooks/useNear'
import { useRepo } from '../../hooks/useRepo'
import { followContent } from '../../lib/flip'
import { flipHint, pressKey } from '../../lib/pointer'
import { cardColours, type CssVars } from '../../lib/theme'
import { titleShape } from '../../lib/title'
import { Commits } from './Commits'
import { Viz } from './Viz'

type ProjectCardProps = {
  project: Project
  index: number
  turn: (flipper: HTMLElement) => void
}

/* One sticky card of the stack. The front is a poster, the back explains the project. */
export function ProjectCard({ project, index, turn }: ProjectCardProps) {
  const flipper = useRef<HTMLDivElement>(null)
  // The commits are asked for when the card comes near the screen, so they are usually there
  // before the first flip. On a slow network they can still arrive after it. On phones that makes
  // the flipped card taller, so I note its height just before and let it glide to the new one.
  const heightBefore = useRef(0)
  const near = useNear(flipper)
  const info = useRepo(project.repo, near, () => {
    heightBefore.current = flipper.current?.offsetHeight ?? 0
  })
  useLayoutEffect(() => {
    if (flipper.current && heightBefore.current) followContent(flipper.current, heightBefore.current)
  }, [info])

  // Links inside a card must not flip it.
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a')) return
    turn(e.currentTarget)
    // the cursor only looks at what is under it when the mouse moves, so I nudge it once
    // to make it drop (or bring back) the "Flip" label right away
    const nudge = new PointerEvent('pointermove', { bubbles: true, clientX: e.clientX, clientY: e.clientY })
    e.currentTarget.dispatchEvent(nudge)
  }
  // only a key pressed on the card itself flips it, not one on a link inside it
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && pressKey(e)) turn(e.currentTarget)
  }
  const stackStyle: CssVars = { '--i': index, ...cardColours(index) }
  // the CSS sizes the title from the number of lines and the width of the longest one (lib/title.ts)
  const title = titleShape(project.title)
  const titleStyle: CssVars = { '--lines': title.lines.length, '--letters': title.letters }
  return (
    <div className="stack-item" style={stackStyle}>
      <div className="scaler">
        <div
          className="flipper"
          ref={flipper}
          role="button"
          tabIndex={0}
          data-sfx
          data-cursor="Flip"
          aria-label={`${project.title}. Flip for details`}
          onClick={onClick}
          onKeyDown={onKeyDown}
        >
          <article className="face front">
            <div className="card-text">
              <h3 style={titleStyle}>
                {title.lines.map((line, i) => (
                  <span key={i}>{line} </span>
                ))}
              </h3>
              <p>{project.line}</p>
              <div className="meta">
                <time>{project.year}</time>
                {project.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
                <em>{flipHint}</em>
              </div>
            </div>
            <Viz kind={project.viz} />
          </article>
          <article className="face back">
            <div className="back-text">
              <h4>{project.title}</h4>
              <p className="detail">{project.detail}</p>
              <ul className="proof">
                {project.stats.map((stat) => (
                  <li key={stat}>{stat}</li>
                ))}
              </ul>
              <div className="acts">
                {project.links.map((link) => (
                  <ExternalLink className="btn solid" key={link.label} href={link.href}>
                    {link.label}
                  </ExternalLink>
                ))}
              </div>
            </div>
            <Commits repo={project.repo} info={info} />
          </article>
        </div>
      </div>
    </div>
  )
}
