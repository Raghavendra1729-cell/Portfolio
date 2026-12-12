import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { BoardKey } from '../lib/keyboard'
import { sound } from '../sound'

const PRESS_MS = 180 // how long a key stays down
const NONE = -1
// the keyboard only answers typing while it is on screen, between these shares of the screen height
const ON_SCREEN = { top: 0.85, bottom: 0.15 }
// typing in a text box, or pressing a button or link somewhere else, is not meant for this keyboard
const NOT_FOR_THE_BOARD = 'input, textarea, select, a, button, [role="button"], [contenteditable]'

/* Which key of the skills keyboard is showing, which is pressed down, and typing on a real
   keyboard. `board` is the .kb element. */
export function useSkillKeyboard(keys: BoardKey[], board: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(0)
  const [down, setDown] = useState(NONE)
  // the last press, so the keys around it can ripple. n flips the animation name so it restarts.
  const [hit, setHit] = useState({ i: NONE, n: 0 })
  const release = useRef(0)

  // The board stays still. Only the key caps move, and they ignore the pointer, so every key
  // answers exactly where it is drawn. The page-wide click listener (hooks/useSound.ts) plays the
  // click sound for real clicks, so press only plays it when nothing else will.
  const press = useCallback((i: number, withSound: boolean) => {
    setActive(i)
    setDown(i)
    setHit((last) => ({ i, n: last.n + 1 }))
    if (withSound) sound.click()
    window.clearTimeout(release.current)
    release.current = window.setTimeout(() => setDown(NONE), PRESS_MS)
  }, [])

  // This listens on the whole window, so it has to leave alone every key press that is meant for
  // something else, or typing in the message box would press skill keys and swallow Space.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.closest?.('.kb')) {
        // Enter or Space on a focused key is that key's own click. Other letters still play the board,
        // so typing keeps working after a key was clicked or tabbed to.
        if ((e.key === 'Enter' || e.key === ' ') && target.closest('button')) return
      } else if (target.closest?.(NOT_FOR_THE_BOARD)) return
      const i = keys.findIndex((key) => key.char && key.char === e.key.toLowerCase())
      if (i < 0 || !board.current) return
      // only while the keyboard itself is on screen, so typing elsewhere is left alone
      const box = board.current.getBoundingClientRect()
      if (box.top > window.innerHeight * ON_SCREEN.top || box.bottom < window.innerHeight * ON_SCREEN.bottom) return
      if (e.key === ' ') e.preventDefault()
      // a held key repeats. The repeats do nothing, but a held Space must still not scroll the page.
      if (e.repeat) return
      press(i, true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keys, board, press])

  return { active, down, hit, press, setActive }
}
