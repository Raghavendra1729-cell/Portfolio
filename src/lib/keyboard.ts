// The layout of the skills keyboard: which letter each key answers to and where it sits.
import { skillRows, spaceKey, type Skill } from '../data'

// group: the name of its row. row, x: where the key sits, x in key widths counting the row's indent.
// char: the key on a real keyboard that presses it.
export type BoardKey = Skill & { group: string; row: number; x: number; char: string }

// the letters of a real keyboard, row by row
const CHARS = ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./']
// each row starts a little further right than the one above, like on a real keyboard
const INDENT = [0, 0.2, 0.5, 0.95]
const SPACE: Pick<BoardKey, 'group' | 'row' | 'x' | 'char'> = { group: 'Under everything', row: 4, x: 5.5, char: ' ' }

// the ripple reaches keys up to this many key widths away, and rows count as a little further apart
const RIPPLE_REACH = 4.5
const ROW_PITCH = 1.1

// every key in order, row by row, with the space bar last
export function boardKeys(): BoardKey[] {
  const rows = skillRows.flatMap((row, r) =>
    row.keys.map((key, k) => ({
      ...key,
      group: row.group,
      row: r,
      x: k + (INDENT[r] ?? 0),
      char: CHARS[r]?.[k] ?? '',
    })),
  )
  return [...rows, { ...spaceKey, ...SPACE }]
}

// How far one key is from another in key widths, or null when the ripple does not reach it.
export function rippleDistance(key: BoardKey, pressed: BoardKey) {
  const distance = Math.hypot(key.x - pressed.x, (key.row - pressed.row) * ROW_PITCH)
  return distance < RIPPLE_REACH ? distance : null
}

// 1 right next to the pressed key, fading to 0 where the ripple ends
export const rippleStrength = (distance: number) => 1 - distance / RIPPLE_REACH
