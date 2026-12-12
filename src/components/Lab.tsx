import { useEffect, useEffectEvent, useRef, type RefObject } from 'react'
import { lookInfo, LOOKS, type Look, type LookChoice, type Season } from '../data'
import { useEscape } from '../hooks/useEscape'
import { songGroups, type SongGroup } from '../lib/songs'
import { PACKS, songById, songName } from '../sound'

// today is the calendar's season, look is the one on screen
export type LabLook = {
  choice: LookChoice
  today: Season
  look: Look
  pack: string
  song: string
  soundOn: boolean
  custom: boolean
}
export type LabActions = {
  // `from` is the chip that was clicked, so the new look can grow in from it
  chooseLook: (choice: LookChoice, from?: HTMLElement) => void
  pickPack: (id: string) => void
  pickSong: (id: string) => void
  toggleSound: () => void
  shuffle: () => void
  reset: () => void
}
type LabProps = {
  open: boolean
  close: (focusBack: boolean) => void
  opener: RefObject<HTMLButtonElement | null>
  look: LabLook
  actions: LabActions
}

// the songs of a group in the group's own order. An id that is not in the catalogue is skipped.
const songsOf = (group: SongGroup) => group.ids.map(songById).filter((song) => song !== undefined)

// a chip that stays pressed while its choice is the current one
const chosen = (on: boolean) => ({ className: on ? 'on' : '', 'aria-pressed': on })

/* The picker for the look, click sounds and music */
export function Lab({ open, close, opener, look, actions }: LabProps) {
  const box = useRef<HTMLElement>(null)
  const shut = useEffectEvent(close)
  // Escape closes it and focus goes back to the "Look and sound" button.
  // Escape inside the message box is left to the message box.
  useEscape(open, '.bottle, #sections-nav', () => close(true))
  useEffect(() => {
    if (!open) return
    box.current?.focus({ preventScroll: true })
    // a click anywhere outside closes it. The opener button is left out, it toggles the panel itself.
    const down = (e: PointerEvent) => {
      const target = e.target as Node
      if (box.current?.contains(target) || opener.current?.contains(target)) return
      shut(false)
    }
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [open, opener])
  if (!open) return null

  // the page may have moved on to another look by itself at its end, and then it is not following the calendar
  const automatic = look.choice === 'auto' && look.look === look.today
  const nothingFalling = look.choice === 'none'
  const nameOf = (id: Look) => lookInfo(id).name.toLowerCase()
  return (
    // data-lenis-prevent lets the wheel scroll this panel instead of the page behind it
    <aside className="lab" id="lab" ref={box} tabIndex={-1} aria-labelledby="lab-title" data-lenis-prevent>
      <div className="lab-head">
        <h2 id="lab-title">Look and sound</h2>
        <button onClick={() => close(true)}>Close</button>
      </div>
      <p className="lab-note">
        The site opens in Paper. Turn Automatic on and it follows the season instead: by the calendar it is{' '}
        {nameOf(look.today)} now. Pick another look, song or click sound and it is saved in this browser.
      </p>

      <h3>Look</h3>
      {/* Automatic is a switch on its own row. The look on screen is a solid chip with "Now" on it,
          and every chip names the look's own song. Words only, no colour swatches. */}
      <button
        className={`lab-auto ${automatic ? 'on' : ''}`}
        aria-pressed={automatic}
        onClick={(e) => actions.chooseLook(automatic ? look.today : 'auto', e.currentTarget)}
      >
        <span>Automatic</span>
        <em>{automatic ? 'On' : 'Off'}</em>
        <i aria-hidden="true" />
      </button>
      <div className="lab-seasons">
        {LOOKS.map(({ id, name, fx, songs }) => (
          <button key={id} {...chosen(look.look === id)} onClick={(e) => actions.chooseLook(id, e.currentTarget)}>
            <b>{name}</b>
            <span>
              {fx}, {songName(songs[0])}
            </span>
            {look.look === id && <em>Now</em>}
          </button>
        ))}
      </div>
      <div className="chips">
        <button {...chosen(nothingFalling)} onClick={() => actions.chooseLook(nothingFalling ? 'auto' : 'none')}>
          Nothing falling
        </button>
      </div>

      <h3>Click sound</h3>
      <div className="chips">
        {PACKS.map((pack) => (
          <button key={pack.id} {...chosen(look.pack === pack.id)} onClick={() => actions.pickPack(pack.id)}>
            {pack.name}
          </button>
        ))}
      </div>
      {/* the main switch sits above the long song list, so it is reachable without scrolling */}
      <button className="lab-sound" onClick={actions.toggleSound}>
        {look.soundOn ? 'Turn sound off' : 'Turn sound on'}
      </button>
      {look.custom && (
        <button className="lab-reset" onClick={actions.reset}>
          Go back to this look's own sounds
        </button>
      )}

      <div className="lab-music">
        <h3>Music</h3>
        <button onClick={actions.shuffle}>Shuffle {nameOf(look.look)}</button>
      </div>
      {/* songs grouped by look, the songs of the look on screen first. Songs that belong to no
          look go last as free picks. */}
      {songGroups(look.look).map((group) => (
        <div key={group.title}>
          <h4 className="lab-group">{group.title}</h4>
          <div className="songs">
            {songsOf(group).map((song) => (
              <button key={song.id} {...chosen(look.song === song.id)} onClick={() => actions.pickSong(song.id)}>
                <b>{song.name}</b>
                <span>{song.mood}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </aside>
  )
}
