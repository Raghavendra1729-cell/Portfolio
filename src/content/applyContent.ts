import { content } from './content.ts'

// The server checks every save, but I check again here so one bad section can never break the
// page. A saved section must have the same basic shape as the built-in one, or it is skipped.
// It gives back how many sections were swapped in.
export function applyContent(saved: unknown): number {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return 0
  let used = 0
  for (const [key, value] of Object.entries(saved)) {
    if (!Object.hasOwn(content, key)) continue
    const target = (content as Record<string, unknown>)[key]
    if (Array.isArray(target)) {
      if (!Array.isArray(value) || !sameShape(target, value, key)) continue
      if (key === 'cover' && value.length < 2) continue // the cover always shows two lines
      target.splice(0, target.length, ...value)
      used++
    } else if (isPlain(value)) {
      // profile and spaceKey are merged, so a field that is left out keeps its built-in text
      const known = Object.entries(value).filter(([k]) => Object.hasOwn(target as object, k))
      if (!known.every(([k, v]) => sameShape((target as Record<string, unknown>)[k], v, k))) continue
      Object.assign(target as object, Object.fromEntries(known))
      used++
    }
  }
  return used
}
const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
// Fields that end up in href or src. A javascript: link there could run code.
const LINK_KEYS = new Set(['href', 'image', 'github', 'linkedin', 'leetcode', 'resume', 'photoHover'])
const UNSAFE_LINK = /^[\s\x00-\x1f]*(javascript|vbscript|data):/i
// Compares a saved value with the built-in one: text with text, lists with lists (every item
// shaped like the first built-in item), objects with every built-in field present.
function sameShape(built: unknown, saved: unknown, key: string): boolean {
  if (typeof built === 'string') return typeof saved === 'string' && !(LINK_KEYS.has(key) && UNSAFE_LINK.test(saved))
  if (Array.isArray(built))
    return Array.isArray(saved) && (built.length === 0 || saved.every((x) => sameShape(built[0], x, key)))
  if (isPlain(built)) return isPlain(saved) && Object.entries(built).every(([k, v]) => sameShape(v, saved[k], k))
  return typeof built === typeof saved
}
