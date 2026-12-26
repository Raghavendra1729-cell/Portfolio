// The checks for saved content.
//
// One bad save (like "projects": "hello") would crash the page for every visitor, so each
// section is checked against the types in src/data.ts before it is saved. A check throws an
// InvalidContent that names the field, like "projects[2].links[0].href must be a link ...".
// A check also gives back a clean copy with only the fields it knows. Unknown fields are
// dropped, so nobody can hide a huge or deeply nested value in a save. If the frontend gets a
// new field, it has to be added here too, or it is dropped on save.
//
// Nothing in this file touches the disk or the network, so it is easy to test.

import { isObject } from './util.mjs'

// What a check throws. The route turns it into a 400 with the same words.
export class InvalidContent extends Error {}

const VIZ = ['server', 'voice', 'agent', 'tokens', 'pipeline', 'search', 'gateway']
const MAX_TEXT = 2000
const MAX_LINK = 500
const MAX_EMAIL = 254
const MAX_LIST = 100
// Only these link types are allowed, so nobody can save a javascript: link. A "/" link must
// stay on this site: "//host" and "/\host" would lead to another site, so they are not allowed.
const SAFE_LINK = /^(https?:\/\/|mailto:|\/(?![/\\]))/i
const EMAIL = /^[^\s@<>()"',;:\\]+@[^\s@<>()"',;:\\]+\.[^\s@<>()"',;:\\]+$/

const bad = (where, what) => { throw new InvalidContent(`${where} ${what}`) }

// Every check is called as check(value, where) and gives back the clean value.
const str = (value, where, max = MAX_TEXT) => {
  if (value === undefined) bad(where, 'is missing')
  if (typeof value !== 'string') bad(where, 'must be text')
  if (value.length > max) bad(where, `is longer than ${max} characters`)
  return value
}
const link = (value, where) => {
  str(value, where, MAX_LINK)
  if (!SAFE_LINK.test(value)) bad(where, 'must be a link that starts with http://, https://, mailto: or a single /')
  return value
}
const linkOrEmpty = (value, where) => (value === '' ? '' : link(value, where))
const email = (value, where) => {
  str(value, where, MAX_EMAIL)
  if (!EMAIL.test(value)) bad(where, 'must be an email address like name@example.com')
  return value
}
const num = (value, where) => {
  if (value === undefined) bad(where, 'is missing')
  if (!Number.isFinite(value) || value < 0) bad(where, 'must be a number that is 0 or more')
  return value
}
const oneOf = (choices) => (value, where) => {
  if (!choices.includes(value)) bad(where, 'must be one of: ' + choices.join(', '))
  return value
}
const list = (each) => (value, where) => {
  if (value === undefined) bad(where, 'is missing')
  if (!Array.isArray(value)) bad(where, 'must be a list')
  if (value.length > MAX_LIST) bad(where, `has more than ${MAX_LIST} items`)
  return value.map((item, i) => each(item, `${where}[${i}]`))
}
const shape = (fields) => (value, where) => {
  if (value === undefined) bad(where, 'is missing')
  if (!isObject(value)) bad(where, 'must be an object')
  const out = {}
  for (const [key, check] of Object.entries(fields)) out[key] = check(value[key], `${where}.${key}`)
  return out
}
// Like shape(), but any field may be left out. A field that is there is still checked.
const partShape = (fields) => (value, where) => {
  if (!isObject(value)) bad(where, 'must be an object')
  const out = {}
  for (const [key, check] of Object.entries(fields)) {
    if (value[key] !== undefined) out[key] = check(value[key], `${where}.${key}`)
  }
  return out
}

const texts = list(str)
const skill = shape({ key: str, name: str, note: str })

const CHECKS = {
  // the frontend merges profile into the built-in one, so any field may be left out
  profile: partShape({
    name: str, fullName: str, role: str, city: str, email,
    github: link, linkedin: link, leetcode: link, resume: link, photoHover: linkOrEmpty,
  }),
  roles: texts,
  bio: texts,
  cover: (value, where) => {
    const lines = texts(value, where)
    if (lines.length < 2 || !lines[0].trim() || !lines[1].trim()) bad(where, 'needs two lines that are not empty')
    return lines
  },
  experience: list(shape({ role: str, place: str, when: str, points: texts })),
  achievements: list(shape({ big: str, small: str, back: str, image: linkOrEmpty })),
  skillRows: list(shape({ group: str, keys: list(skill) })),
  spaceKey: skill,
  projects: list(shape({
    id: str, title: str, line: str, year: str, detail: str, repo: str,
    tags: texts, stats: texts,
    links: list(shape({ label: str, href: link })),
    viz: oneOf(VIZ),
  })),
  moreProjects: list(shape({ title: str, line: str, stack: str, href: link })),
  cp: list(shape({
    site: str, href: linkOrEmpty, title: str, rating: num, max: num, solved: num, top: num, history: list(num),
  })),
  facts: list((value, where) => {
    const pair = texts(value, where)
    if (pair.length !== 2) bad(where, 'must be a pair like ["Label", "Value"]')
    return pair
  }),
}

// The section names come from CHECKS, so a new section needs a check before it can be saved.
export const SECTIONS = Object.keys(CHECKS)

// Checks the body of a save. Gives back the clean copy of every section in it. null is
// always fine and is kept, because it means "go back to the built-in version".
// Every section is checked before anything is written, so one bad section stops the whole save.
export function checkSections(body) {
  const unknown = Object.keys(body).filter((name) => !SECTIONS.includes(name))
  if (unknown.length) throw new InvalidContent('Unknown section: ' + unknown.join(', '))
  const clean = {}
  for (const [name, value] of Object.entries(body)) clean[name] = value === null ? null : CHECKS[name](value, name)
  return clean
}

// Content saved before these checks existed may still be bad. I leave such a section out,
// so visitors get the built-in one instead of a broken page, and good ones come back clean.
export function goodSections(saved) {
  const out = {}
  for (const [name, value] of Object.entries(saved)) {
    if (!Object.hasOwn(CHECKS, name)) continue
    try { out[name] = CHECKS[name](value, name) } catch {}
  }
  return out
}

// What content.json should hold after a save: the old sections with the changes on top.
// Old sections that are bad or unknown are dropped from the file on this write.
export function applyChanges(saved, changes) {
  const next = { ...saved, ...changes }
  for (const [name, value] of Object.entries(changes)) if (value === null) delete next[name]
  return goodSections(next)
}
