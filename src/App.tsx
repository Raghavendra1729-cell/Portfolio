import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Cursor } from './components/Cursor'
import { Guard } from './components/Guard'
import { Lab } from './components/Lab'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { SHOW_OPEN_SOURCE } from './data'
import { usePageEnd } from './hooks/usePageEnd'
import { usePageLook } from './hooks/usePageLook'
import { useSettings, type LookChoice } from './hooks/useSettings'
import { useSound } from './hooks/useSound'
import { calm } from './lib/motion'
import { startScroll, stayAtBottom } from './lib/scroll'
import { bottomCentre, canGrowIn, centreOf, growInFrom, type Point } from './lib/seasonSwitch'
import { markSeen, seenBefore } from './lib/storage'
import { About } from './sections/About'
import { Achievements } from './sections/Achievements'
import { Bottle } from './sections/Bottle'
import { Competitive } from './sections/Competitive'
import { Contact } from './sections/Contact'
import { Experience } from './sections/Experience'
import { Headline } from './sections/Headline'
import { Hero } from './sections/Hero'
import { OpenSource } from './sections/OpenSource'
import { Ribbons } from './sections/Ribbons'
import { Skills } from './sections/Skills'
import { Work } from './sections/Work'

// the words on the two pairs of ribbons: under the numbers (what I work with and what I built),
// and above the contact section
const RIBBONS_TOP = {
  a: ['Python', 'C++', 'FastAPI', 'Redis', 'PostgreSQL', 'Docker', 'Kubernetes'],
  b: ['HTTP servers', 'Voice agents', 'Browser agents', 'Thread pools', 'Raw sockets', 'Local LLMs'],
}
const RIBBONS_BOTTOM = {
  a: ['Backend systems', 'AI engineering', 'AI infrastructure', 'Forward deployed engineering'],
  b: ['Say hello', 'Write to me', 'Let us build', 'Say hello', 'Write to me'],
}

// only the home page exists. Any other path shows the home page with a small note.
const isHome = (path: string) => path === '/' || path === '/index.html'
// read once when the page loads, before the address bar is changed to "/"
const openedOnUnknownPath = !isHome(location.pathname)

export default function App() {
  const [ready, setReady] = useState(() => calm || seenBefore())
  const [lost, setLost] = useState(openedOnUnknownPath)
  const [labOpen, setLabOpen] = useState(false)
  const lookRef = useRef<HTMLButtonElement>(null)

  useEffect(startScroll, [])
  useEffect(() => {
    if (ready) markSeen()
  }, [ready])
  // put "/" in the address bar so a reload or a shared link is the real home page
  useEffect(() => {
    if (openedOnUnknownPath) history.replaceState(null, '', '/' + location.search + location.hash)
  }, [])

  const settings = useSettings()
  const { choice, today, look, falling, theme, pack, song } = settings
  usePageLook(theme, settings.onPage)
  const { soundOn, music, toggleSound, toggleMusic, nextSong, shuffle, pickPack, pickSong } = useSound(settings)

  // A new look grows in as a circle from a point on the screen (a view transition).
  // Without view transitions, or with reduced motion, it just switches.
  const switchLook = (change: () => void, from?: Point) => {
    if (!from || !canGrowIn()) return flushSync(change)
    growInFrom(from, () => flushSync(change))
  }
  const chooseLook = (next: LookChoice, from?: HTMLElement) =>
    switchLook(() => settings.chooseLook(next), from && centreOf(from))
  const changeTheme = (from: HTMLElement) => chooseLook(settings.nextLook, from)
  // At the end of the page the site moves on to the next look by itself, from the bottom of the screen.
  usePageEnd(() => {
    switchLook(settings.passToNextLook, bottomCentre())
    stayAtBottom()
  })

  const closeLab = (focusBack: boolean) => {
    setLabOpen(false)
    if (focusBack) lookRef.current?.focus()
  }

  return (
    <>
      {!ready && <Preloader onDone={() => setReady(true)} />}
      <Guard name="cursor">
        <Cursor />
      </Guard>
      <Guard name="nav">
        <Nav
          soundOn={soundOn}
          toggleSound={toggleSound}
          labOpen={labOpen}
          lookRef={lookRef}
          toggleLab={() => setLabOpen((isOpen) => !isOpen)}
        />
      </Guard>
      <Guard name="look and sound">
        <Lab
          open={labOpen}
          close={closeLab}
          opener={lookRef}
          look={{ choice, today, look, pack, song, soundOn, custom: settings.custom }}
          actions={{ chooseLook, pickPack, pickSong, toggleSound, shuffle, reset: settings.clearPicks }}
        />
      </Guard>
      <main>
        <Guard name="cover">
          <Hero ready={ready} season={falling} theme={theme} changeTheme={changeTheme} changeMusic={nextSong} />
        </Guard>
        <Guard name="numbers">
          <Headline />
        </Guard>
        <Guard name="ribbons">
          <Ribbons {...RIBBONS_TOP} />
        </Guard>
        <Guard name="work">
          <Work />
        </Guard>
        <Guard name="skills">
          <Skills />
        </Guard>
        <Guard name="experience">
          <Experience />
        </Guard>
        <Guard name="achievements">
          <Achievements />
        </Guard>
        <Guard name="competitive programming">
          <Competitive />
        </Guard>
        {SHOW_OPEN_SOURCE && (
          <Guard name="open source">
            <OpenSource />
          </Guard>
        )}
        <Guard name="about">
          <About music={music} song={song} toggleMusic={toggleMusic} nextSong={nextSong} changeTheme={changeTheme} />
        </Guard>
        <Guard name="ribbons">
          <Ribbons {...RIBBONS_BOTTOM} />
        </Guard>
        <Guard name="contact">
          <Contact />
        </Guard>
      </main>
      <Guard name="message bottle">
        <Bottle />
      </Guard>
      {lost && (
        <div className="lost" role="status">
          <span>That page does not exist, so here is the home page.</span>
          <button onClick={() => setLost(false)} aria-label="Dismiss this note">
            Close
          </button>
        </div>
      )}
    </>
  )
}
