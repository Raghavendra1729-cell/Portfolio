import { useEffect, useState, type RefObject } from 'react'

// one screen above and below what is on screen counts as near
const NEAR = '100% 0px'

// true from the moment the element first comes near the screen. It never goes back to false.
export function useNear(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: NEAR })
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [ref, near])
  return near
}
