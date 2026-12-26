import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ExternalLink } from '../components/ExternalLink'
import { Kinetic } from '../components/Kinetic'
import { QuickSwitch } from '../components/QuickSwitch'
import { SeasonFx } from '../components/SeasonFx'
import { classOf, cover, profile, roles, type Falling } from '../data'
import { flip, prepFlippers, unflip } from '../lib/flip'
import { calm } from '../lib/motion'
import { pressKey } from '../lib/pointer'
import { go } from '../lib/scroll'

const PHOTO = '/photo.jpg'
// how far the photo leans towards the pointer, in degrees, from one edge of the screen to the other
const TILT = { sideways: 18, upDown: 12 }
// how far each giant line has moved when the cover is gone, in percent of its width
const LINES_APART = 28

// the cover's entrance: the giant lines rise, the photo spins in, then the small text fades up
function playEntrance() {
  gsap
    .timeline({ defaults: { ease: 'power4.out' } })
    .fromTo('.hero .giant span', { yPercent: 118 }, { yPercent: 0, duration: 1.15, stagger: 0.03 })
    .fromTo(
      '.portrait .flipper',
      { rotateY: -200, y: 120, opacity: 0 },
      { rotateY: 0, y: 0, opacity: 1, duration: 1.5, ease: 'power3.out' },
      0.25,
    )
    .fromTo(
      '.hero-who > *, .hero-foot > *',
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.7, stagger: 0.07 },
      0.7,
    )
}

// on scroll the two giant lines slide apart, and come back on the way up. It moves a wrapper around
// each line, so it never touches the letters (entrance, cursor stretch) or the line's own lean.
function partLines(hero: HTMLElement) {
  const slide = (line: string, to: number) =>
    gsap.fromTo(
      line,
      { xPercent: 0 },
      {
        xPercent: to,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      },
    )
  slide('.slide-first', -LINES_APART)
  slide('.slide-second', LINES_APART)
}

// the photo leans towards the pointer while it moves over the cover
function tiltWithPointer(hero: HTMLElement) {
  const tilt = hero.querySelector('.tilt')
  const move = (e: PointerEvent) => {
    gsap.to(tilt, {
      rotationY: (e.clientX / window.innerWidth - 0.5) * TILT.sideways,
      rotationX: -(e.clientY / window.innerHeight - 0.5) * TILT.upDown,
      duration: 0.6,
      ease: 'power3',
      overwrite: 'auto',
    })
  }
  hero.addEventListener('pointermove', move)
  return () => hero.removeEventListener('pointermove', move)
}

// the spot under the cursor shows the plain photo, slightly zoomed
function moveLens(e: ReactPointerEvent<HTMLDivElement>) {
  const side = e.currentTarget
  if (!side.classList.contains('lens-on')) requestAnimationFrame(() => side.classList.add('lens-on'))
  // offsetX and offsetY are measured inside the card itself, so they stay right while the card is
  // rotated and tilted
  side.style.setProperty('--mx', e.nativeEvent.offsetX + 'px')
  side.style.setProperty('--my', e.nativeEvent.offsetY + 'px')
}
const hideLens = (e: ReactPointerEvent<HTMLDivElement>) => e.currentTarget.classList.remove('lens-on')

// a link to a section scrolls there smoothly instead of jumping
const scrollTo = (id: string) => (e: MouseEvent) => {
  e.preventDefault()
  go(id)
}
const toWork = scrollTo('work')
const toContact = scrollTo('contact')

type HeroProps = {
  ready: boolean
  season: Falling
  theme: string
  changeTheme: (from: HTMLElement) => void
  changeMusic: () => void
}

export function Hero({ ready, season, theme, changeTheme, changeMusic }: HeroProps) {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const hero = ref.current
      if (calm || !ready || !hero) return
      playEntrance()
      // once the cover has scrolled away, the photo turns back to its front
      ScrollTrigger.create({
        trigger: hero,
        start: 'bottom 45%',
        onEnter: () => unflip(hero.querySelector('.portrait .flipper')),
      })
      gsap.to('.portrait', {
        yPercent: -14,
        rotate: 7,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      })
      partLines(hero)
      return tiltWithPointer(hero)
    },
    { scope: ref, dependencies: [ready] },
  )

  useLayoutEffect(() => prepFlippers(ref.current), [])

  // the page can scroll away under a still cursor, so the spot is switched off on scroll too
  useEffect(() => {
    const off = () => ref.current?.querySelector('.lens-on')?.classList.remove('lens-on')
    window.addEventListener('scroll', off, { passive: true })
    return () => window.removeEventListener('scroll', off)
  }, [])

  return (
    <section className="hero" id="top" ref={ref}>
      <SeasonFx kind={season} theme={theme} />
      <div className="cover">
        <div className="cover-text">
          <div className="hero-who">
            <b>{profile.fullName}</b>
            <p>
              {profile.role} in {profile.city}, class of {classOf}. I like building backend and AI projects and learning
              how they work.
            </p>
          </div>
          <h1 aria-label={cover.join(' ')}>
            <span className="slide-first">
              <Kinetic text={cover[0]} className="l1" cap={0.2} aria-hidden="true" />
            </span>
            <span className="slide-second">
              <Kinetic text={cover[1]} className="l2" cap={0.28} aria-hidden="true" />
            </span>
          </h1>
          {/* every tag goes to the contact section, because that is what someone with such a role wants next */}
          <ul className="roles" aria-label="Roles I am open to. Each one goes to the contact section">
            <li>
              <a href="#contact" onClick={toContact}>
                Open to
              </a>
            </li>
            {roles.map((role) => (
              <li key={role}>
                <a href="#contact" onClick={toContact}>
                  {role}
                </a>
              </li>
            ))}
          </ul>
          <div className="hero-foot">
            <div className="acts">
              <a className="btn solid" href="#work" onClick={toWork}>
                See the work
              </a>
              <ExternalLink className="btn" href={profile.resume}>
                Download resume
              </ExternalLink>
            </div>
            <p className="reach">
              <span>
                <ExternalLink href={profile.github}>GitHub</ExternalLink>
                <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
                <a href={`mailto:${profile.email}`}>Email</a>
              </span>
            </p>
            <QuickSwitch changeTheme={changeTheme} changeMusic={changeMusic} />
          </div>
        </div>

        <div className="portrait">
          <div className="tilt">
            <div
              className="flipper"
              role="button"
              tabIndex={0}
              data-sfx
              aria-label="Flip the photo"
              onClick={(e) => flip(e.currentTarget)}
              onKeyDown={(e) => pressKey(e) && flip(e.currentTarget)}
            >
              <div className="side front duo" onPointerMove={moveLens} onPointerLeave={hideLens}>
                <img
                  src={PHOTO}
                  alt="Portrait of Raghavendra"
                  width={900}
                  height={900}
                  decoding="async"
                  fetchPriority="high"
                />
                <div className="lens" aria-hidden="true">
                  <img
                    src={profile.photoHover || PHOTO}
                    className={profile.photoHover ? 'other' : ''}
                    alt=""
                    decoding="async"
                  />
                </div>
                <i className="lens-ring" aria-hidden="true" />
              </div>
              <div className="side back">
                <b>R</b>
                <p>Hi, I am Raghavendra. Thanks for stopping by.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
