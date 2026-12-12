import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ExternalLink } from '../components/ExternalLink'
import { Kinetic } from '../components/Kinetic'
import { profile } from '../data'
import { calm, onceAt } from '../lib/motion'

export function Contact() {
  const ref = useRef<HTMLElement>(null)
  const mailto = `mailto:${profile.email}`
  useGSAP(
    () => {
      if (calm) return
      gsap.fromTo(
        '.contact .giant span',
        { yPercent: 118 },
        {
          yPercent: 0,
          duration: 1.1,
          stagger: 0.05,
          ease: 'power4.out',
          scrollTrigger: onceAt('.contact .giant', 'top 88%'),
        },
      )
    },
    { scope: ref },
  )
  return (
    <section className="contact" id="contact" ref={ref} aria-labelledby="contact-title">
      <h2 className="sr-only" id="contact-title">
        Contact
      </h2>
      <p className="contact-line">
        I am looking for backend, AI engineering, AI infrastructure and FDE roles. If you have one, write to me.
      </p>
      <Kinetic as="a" text="Say hello" href={mailto} />
      <div className="links">
        <a href={mailto}>{profile.email}</a>
        <ExternalLink href={profile.github}>GitHub</ExternalLink>
        <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
        <ExternalLink href={profile.resume}>Resume</ExternalLink>
      </div>
    </section>
  )
}
