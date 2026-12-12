import { useEffect, useEffectEvent } from 'react'

// Escape is handled in three places (the nav menu, "Look and sound" and the bottle). Each one
// names the others in `notFrom` and ignores key presses that come from inside them, so one
// Escape does not close the wrong thing.
export function useEscape(listening: boolean, notFrom: string, onEscape: () => void) {
  const escape = useEffectEvent(onEscape)
  useEffect(() => {
    if (!listening) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as Element).closest?.(notFrom)) return
      escape()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [listening, notFrom])
}
