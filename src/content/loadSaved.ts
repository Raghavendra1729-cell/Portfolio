import { applyContent } from './applyContent.ts'

const WAIT_MS = 1500

// Ask the backend for saved content. If it is slow or not there, the built-in content is used.
// It gives back true when saved content is now on the page.
export async function loadSavedContent(): Promise<boolean> {
  try {
    const stop = new AbortController()
    const timer = setTimeout(() => stop.abort(), WAIT_MS)
    const answer = await fetch('/api/content', { signal: stop.signal })
    clearTimeout(timer)
    if (!answer.ok || !answer.headers.get('content-type')?.includes('json')) return false
    const body: unknown = await answer.json()
    try {
      return applyContent(body) > 0
    } catch {
      // applyContent broke half way, so some saved content may be in. Saying true lets PageGuard
      // reload with the built-in content if the page breaks.
      return true
    }
  } catch {
    // no backend: carry on with what is built in
    return false
  }
}
