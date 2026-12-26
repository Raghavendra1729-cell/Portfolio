import { useEffect, useRef } from 'react'
import { ExternalLink } from '../components/ExternalLink'
import { profile } from '../data'
import { calm } from '../lib/motion'
import { FlapRow } from './contact/FlapRow'
import { startBoard } from './contact/board'
import { CopyEmail } from './contact/CopyEmail'

export function Contact() {
  const ref = useRef<HTMLElement>(null)
  const mailto = `mailto:${profile.email}`

  useEffect(() => {
    if (!calm && ref.current) return startBoard(ref.current)
  }, [])

  return (
    <section className="contact" id="contact" ref={ref} aria-labelledby="contact-title">
      <h2 className="sr-only" id="contact-title">
        Contact
      </h2>
      <div className="say-grid">
        {/* one link for the whole greeting. The text beside "Say" lies on top of its empty corner. */}
        <a className="say" href={mailto} aria-label="Say hello, write me an email">
          <span className="say-word" aria-hidden="true">
            <span>S</span>
            <span>a</span>
            <span>y</span>
          </span>
          <FlapRow />
        </a>
        <div className="say-side">
          <p>
            I am looking for backend, AI engineering, AI infrastructure and FDE roles. If you have one, or just want to
            talk, write to me.
          </p>
          <div className="acts">
            <a className="btn solid" href={mailto}>
              Write me an email
            </a>
            <CopyEmail email={profile.email} />
          </div>
          <div className="links">
            <ExternalLink href={profile.github}>GitHub</ExternalLink>
            <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
            <ExternalLink href={profile.resume}>Resume</ExternalLink>
          </div>
        </div>
      </div>
    </section>
  )
}
