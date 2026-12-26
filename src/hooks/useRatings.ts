import { useEffect, useState } from 'react'
import { cp } from '../data'
import { loadRatings, withLive } from '../lib/ratings'

// My standing on each coding site. It starts with the built-in numbers and swaps in the live
// ones when they arrive.
export function useRatings() {
  const [standings, setStandings] = useState(cp)
  useEffect(() => {
    loadRatings().then((live) => setStandings(cp.map((built) => withLive(built, live))))
  }, [])
  return standings
}
