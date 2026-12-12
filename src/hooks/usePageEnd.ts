import { useEffect, useEffectEvent } from 'react'

// the last section of the page
const LAST = '#contact'
// "Look and sound", the message box and the small-screen menu. While one is open the page end is ignored.
const OPEN_PANELS = '.lab, .bottle.open, .nav.open'
// the bottom edge counts as on screen from this many pixels away, because scroll positions are not whole numbers
const SLACK = 2

// Calls `onEnd` when the visitor reaches the end of the page (the bottom of the last section is on
// screen). Once per arrival: they have to scroll back up above the last section before it can
// happen again. An arrival while a panel is open is used up without a call.
export function usePageEnd(onEnd: () => void) {
  const reached = useEffectEvent(onEnd)
  useEffect(() => {
    let armed = true
    const check = () => {
      const box = document.querySelector(LAST)?.getBoundingClientRect()
      if (!box) return
      if (box.top > window.innerHeight) armed = true
      else if (armed && box.bottom <= window.innerHeight + SLACK) {
        armed = false
        if (!document.querySelector(OPEN_PANELS)) reached()
      }
    }
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])
}
