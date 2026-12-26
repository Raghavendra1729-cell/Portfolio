import { useRef, useState, type MouseEvent, type RefObject } from 'react'
import { profile } from '../data'
import { useEscape } from '../hooks/useEscape'
import { go } from '../lib/scroll'
import { ExternalLink } from './ExternalLink'

// section id and the word shown for it. Open source is left out on purpose.
const LINKS = [
  ['work', 'Work'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['achievements', 'Achievements'],
  ['cp', 'CP'],
  ['about', 'About'],
  ['contact', 'Contact'],
]

type NavProps = {
  soundOn: boolean
  waiting: boolean // the browser has not let the sound start yet
  toggleSound: () => void
  labOpen: boolean
  lookRef: RefObject<HTMLButtonElement | null>
  toggleLab: () => void
}

export function Nav({ soundOn, waiting, toggleSound, labOpen, lookRef, toggleLab }: NavProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLButtonElement>(null)
  // Escape closes the small-screen menu and puts focus back on the menu button.
  // Presses that come from the message box or the picker are theirs to handle.
  useEscape(open, '.bottle, .lab', () => {
    setOpen(false)
    menuRef.current?.focus()
  })
  const tapFirst = waiting && !soundOn
  const soundLabel = tapFirst ? 'Tap for sound' : soundOn ? 'Sound on' : 'Sound off'
  const toTop = (e: MouseEvent) => {
    e.preventDefault()
    go('top')
  }
  const toSection = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    go(id)
  }
  return (
    <header className={`nav ${open ? 'open' : ''}`}>
      <a className="who" href="#top" onClick={toTop}>
        {profile.name}
      </a>
      <nav id="sections-nav" aria-label="Sections">
        {LINKS.map(([id, text]) => (
          <a key={id} href={`#${id}`} onClick={toSection(id)}>
            {text}
          </a>
        ))}
        <ExternalLink href={profile.resume}>Resume</ExternalLink>
      </nav>
      <button
        className="menu"
        ref={menuRef}
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-expanded={open}
        aria-controls="sections-nav"
        aria-label={open ? 'Close the menu' : 'Open the menu'}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <button className="look" ref={lookRef} onClick={toggleLab} aria-expanded={labOpen} aria-controls="lab">
        Look and sound
      </button>
      <button
        className={`eq ${soundOn ? 'on' : ''}`}
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={tapFirst ? soundLabel : soundOn ? 'Turn sound off' : 'Turn sound on'}
      >
        <i />
        <i />
        <i />
        <i />
        <span>{soundLabel}</span>
      </button>
    </header>
  )
}
