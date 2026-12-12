// a phone or tablet is tapped, everything else is clicked
export const coarse = window.matchMedia('(pointer: coarse)').matches
export const pressWord = coarse ? 'Tap' : 'Click'
export const flipHint = `${pressWord} to flip`

// role="button" elements have to answer Space as well as Enter, like a real button
export const pressKey = (e: { key: string; preventDefault: () => void }) => {
  if (e.key !== 'Enter' && e.key !== ' ') return false
  e.preventDefault()
  return true
}
