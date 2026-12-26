import { Fragment, useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { QuickSwitch } from '../components/QuickSwitch'
import { SectionHead } from '../components/SectionHead'
import { bio, facts } from '../data'
import { calm, onceAt } from '../lib/motion'
import { SONGS, songById } from '../sound'

type AboutProps = {
  music: boolean
  song: string
  toggleMusic: () => void
  nextSong: () => void
  changeTheme: (from: HTMLElement) => void
}

export function About({ music, song, toggleMusic, nextSong, changeTheme }: AboutProps) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (calm) return
      // the words of the bio fill in from faint to full as they are scrolled through
      gsap.fromTo(
        '.bio .word',
        { opacity: 0.35 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: '.bio-text', start: 'top 90%', end: 'center center', scrub: true },
        },
      )
      // the photo swings open like a door, and the facts slide in from the right
      gsap.fromTo(
        '.about-pic .inner',
        { rotateY: -95, opacity: 0 },
        { rotateY: 0, opacity: 1, duration: 1.3, ease: 'power3.out', scrollTrigger: onceAt('.about-pic', 'top 78%') },
      )
      gsap.fromTo(
        '.facts li',
        { opacity: 0, x: 30 },
        {
          opacity: 1,
          x: 0,
          stagger: 0.08,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: onceAt('.facts', 'top 85%'),
        },
      )
    },
    { scope: ref },
  )
  const track = songById(song) ?? SONGS[0]
  return (
    <section className="about" id="about" ref={ref}>
      <SectionHead title="About" />
      <div className="about-grid">
        <div className="about-left">
          <div className="about-pic">
            <div className="inner duo">
              <img src="/photo.jpg" alt="" width={900} height={900} loading="lazy" decoding="async" />
            </div>
          </div>
          {/* the label and buttons follow the music only. Pausing leaves click sounds alone. */}
          <div className={`player ${music ? 'on' : ''}`}>
            <div className="disc" aria-hidden="true">
              <i />
            </div>
            <div className="now">
              <span>{music ? 'Now playing' : 'Music is off'}</span>
              <b>{track.name}</b>
            </div>
            <button onClick={toggleMusic}>{music ? 'Pause' : 'Play'}</button>
            <button onClick={nextSong}>Next</button>
          </div>
          <QuickSwitch changeTheme={changeTheme} changeMusic={nextSong} />
        </div>
        <div className="bio">
          <div className="bio-text">
            {bio.map((paragraph) => (
              <p key={paragraph}>
                {paragraph.split(' ').map((word, i) => (
                  <Fragment key={i}>
                    <span className="word">{word}</span>{' '}
                  </Fragment>
                ))}
              </p>
            ))}
          </div>
          <ul className="facts">
            {facts.map(([what, detail]) => (
              <li key={what}>
                <span>{what}</span>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
