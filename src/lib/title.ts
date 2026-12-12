// How a project title is set on the front of its card. The title is cut into lines here, and the
// CSS sizes it from two numbers: how many lines there are and how wide the longest one is.

// How wide a letter is in the condensed title face, counted in plain lowercase letters.
// I measured the font: "i" and "l" are about half an "a", capitals a fifth more, "m" and "w" much more.
const NARROW_LETTERS = /[fijlrtI.,:;'!|/-]/
const WIDEST_LETTERS = /[mwMW]/
const CAPITAL_LETTERS = /[A-Z]/
const LETTER_WIDTH = { narrow: 0.5, plain: 1, capital: 1.2, widest: 1.6 }

// one or two words get a line each. Longer titles are packed into two lines, or three when they are long.
const WORDS_WITH_OWN_LINE = 2
const TWO_LINES_HOLD = 28 // letter widths that still read well on two lines

function letterWidth(letter: string) {
  if (WIDEST_LETTERS.test(letter)) return LETTER_WIDTH.widest
  if (NARROW_LETTERS.test(letter)) return LETTER_WIDTH.narrow
  if (CAPITAL_LETTERS.test(letter)) return LETTER_WIDTH.capital
  return LETTER_WIDTH.plain
}

// the width of a piece of text, in plain lowercase letters
export const textWidth = (text: string) => [...text].reduce((sum, letter) => sum + letterWidth(letter), 0)

const widestLine = (lines: string[]) => Math.max(0, ...lines.map(textWidth))

// Packs the words into this many lines of about the same width, keeping the words in order.
// A line takes the next word when that brings it closer to an even share of what is left.
function evenLines(words: string[], lineCount: number): string[] {
  if (lineCount <= 1) return [words.join(' ')]
  const evenShare = textWidth(words.join(' ')) / lineCount
  let taken = 1
  // the other lines need at least one word each
  const mostWords = words.length - (lineCount - 1)
  const lineOf = (count: number) => words.slice(0, count).join(' ')
  const offBy = (count: number) => Math.abs(textWidth(lineOf(count)) - evenShare)
  while (taken < mostWords && offBy(taken + 1) < offBy(taken)) taken++
  return [lineOf(taken), ...evenLines(words.slice(taken), lineCount - 1)]
}

// the lines a title is shown on: "Sasta Ollama" is two lines, "Diablo" is one
export function titleLines(title: string): string[] {
  const words = title.split(/\s+/).filter(Boolean)
  // an empty title still has one (empty) line, so the CSS never divides by zero lines
  if (words.length === 0) return ['']
  if (words.length <= WORDS_WITH_OWN_LINE) return words
  const lineCount = textWidth(words.join(' ')) <= TWO_LINES_HOLD ? 2 : 3
  return evenLines(words, lineCount)
}

// what the CSS needs to size the title: the lines, and the width of the longest one in letters
export function titleShape(title: string) {
  const lines = titleLines(title)
  // a title is never empty on the page, but a width of zero would break the division in the CSS
  return { lines, letters: Math.max(1, widestLine(lines)) }
}
