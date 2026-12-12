// What the site remembers in the browser. Every key starts with pf2-.
const PREFIX = 'pf2-'

// a saved choice, or '' when nothing was saved
export const saved = (key: string) => localStorage.getItem(PREFIX + key) ?? ''

// an empty value removes the choice, so the site goes back to the season's own
export const keep = (key: string, value: string) => {
  if (value) localStorage.setItem(PREFIX + key, value)
  else localStorage.removeItem(PREFIX + key)
}

// The preloader shows once per browser session. Later loads in the same tab go straight to the cover.
// sessionStorage can throw in some private modes, so a failure just means "show it".
const SEEN = PREFIX + 'seen'
export const seenBefore = () => {
  try {
    return sessionStorage.getItem(SEEN) === '1'
  } catch {
    return false
  }
}
export const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN, '1')
  } catch {
    // nothing to do: the preloader just shows again next time
  }
}
