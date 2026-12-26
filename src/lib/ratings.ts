// My live ratings. Only my own backend is asked, so without it the built-in numbers stay.
import type { CpSite } from '../data'

// what /api/ratings gives for one site. solved and top are only there for some sites.
type LiveSite = Pick<CpSite, 'site' | 'title' | 'rating' | 'max' | 'history'> & { solved?: number; top?: number }

async function fetchRatings(): Promise<LiveSite[]> {
  try {
    const answer = await fetch('/api/ratings')
    if (!answer.ok || !answer.headers.get('content-type')?.includes('json')) return []
    const list: unknown = await answer.json()
    return Array.isArray(list) ? list.filter(isGood) : []
  } catch {
    return []
  }
}

const isRating = (n: unknown) => typeof n === 'number' && n >= 1 && n <= 4000

// a wrong or half empty answer is skipped, so the page never shows a bad number
const isGood = (live: LiveSite) =>
  !!live && isRating(live.rating) && isRating(live.max) && Array.isArray(live.history) && live.history.every(isRating)

let once: Promise<LiveSite[]> | null = null
export function loadRatings(): Promise<LiveSite[]> {
  once ??= fetchRatings()
  return once
}

// the built-in row with the live numbers on top
export function withLive(built: CpSite, live: LiveSite[]): CpSite {
  const now = live.find((one) => one.site === built.site)
  if (!now) return built
  return {
    ...built,
    rating: now.rating,
    max: now.max,
    history: now.history,
    title: now.title || built.title,
    solved: now.solved || built.solved,
    top: now.top || built.top,
  }
}
