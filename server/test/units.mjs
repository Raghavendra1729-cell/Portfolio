// Tests for the small functions that need no running server. Run them with: npm test
//
// server/test.mjs starts real servers and checks every route from outside. These call a
// function directly, so they are quick and can try many odd inputs.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { config } from '../config.mjs'
import { InvalidContent, SECTIONS, checkSections, goodSections, applyChanges } from '../content.mjs'
import { clientIp, pickEncoding } from '../http.mjs'
import { cut, readMessage, secondsUntilFree, withIds } from '../messages.mjs'
import { findRoute } from '../router.mjs'
import { readCodechef } from '../ratings.mjs'
import { locate, cacheControl, parseRange } from '../static.mjs'

/* ---------- config ---------- */
test('the settings cannot be changed after the start', () => {
  assert.ok(Object.isFrozen(config))
  assert.ok(Object.isFrozen(config.repos))
  assert.throws(() => { config.adminToken = 'other' }, TypeError)
})

/* ---------- ratings ---------- */
test('readCodechef reads the history off the page and refuses nonsense', () => {
  const page = 'Highest Rating 1661 var all_rating = [{"rating":"1500"},{"rating":"1605"}];'
  assert.deepEqual(readCodechef(page), {
    site: 'CodeChef', rating: 1605, history: [1500, 1605], max: 1661, title: '3 star',
  })
  for (const bad of ['', 'var all_rating = [];', 'var all_rating = [{"rating":"0"}];']) {
    assert.throws(() => readCodechef(bad), bad)
  }
})

/* ---------- content ---------- */
test('checkSections gives back a clean copy and keeps null', () => {
  const clean = checkSections({ roles: ['a'], bio: null, profile: { name: 'Me', extra: 'x' } })
  assert.deepEqual(clean, { roles: ['a'], bio: null, profile: { name: 'Me' } })
})

test('checkSections names every unknown section, and the field of a bad one', () => {
  const unknown = new InvalidContent('Unknown section: hacked, other')
  assert.throws(() => checkSections({ hacked: 1, roles: ['a'], other: 2 }), unknown)
  assert.throws(() => checkSections({ roles: ['a', 3] }), new InvalidContent('roles[1] must be text'))
  // names that every object has must not count as sections
  for (const name of ['constructor', 'toString', '__proto__']) {
    assert.throws(() => checkSections(JSON.parse(`{"${name}": []}`)), InvalidContent, name)
  }
  assert.ok(SECTIONS.includes('projects') && !SECTIONS.includes('constructor'))
})

test('goodSections leaves out bad and unknown sections', () => {
  const saved = { roles: ['fine'], projects: 'hello', cover: ['only one line'], hacked: true }
  assert.deepEqual(goodSections(saved), { roles: ['fine'] })
})

test('applyChanges puts the changes on top, removes null sections and drops old bad ones', () => {
  const saved = { roles: ['old'], bio: ['old bio'], projects: 'hello' }
  assert.deepEqual(applyChanges(saved, { roles: ['new'], bio: null }), { roles: ['new'] })
  assert.deepEqual(saved, { roles: ['old'], bio: ['old bio'], projects: 'hello' }) // the old object is not touched
})

/* ---------- http ---------- */
const requestFrom = (remoteAddress, forwarded) => ({
  socket: { remoteAddress },
  headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded },
})

test('clientIp ignores x-forwarded-for unless a proxy is trusted, and counts from the end', () => {
  const req = requestFrom('10.0.0.9', '1.1.1.1, 2.2.2.2, 3.3.3.3')
  assert.equal(clientIp(req, 0), '10.0.0.9')
  assert.equal(clientIp(req, 1), '3.3.3.3')
  assert.equal(clientIp(req, 2), '2.2.2.2')
  // more proxies than addresses, or no header at all: fall back to the real connection
  assert.equal(clientIp(req, 5), '10.0.0.9')
  assert.equal(clientIp(requestFrom('10.0.0.9'), 1), '10.0.0.9')
  assert.equal(clientIp(requestFrom('10.0.0.9', ' , '), 1), '10.0.0.9')
})

test('pickEncoding prefers brotli and respects q=0', () => {
  const pick = (header) => pickEncoding({ headers: { 'accept-encoding': header } })
  assert.equal(pick('gzip, deflate, br'), 'br')
  assert.equal(pick('GZIP'), 'gzip')
  assert.equal(pick('br;q=0, gzip;q=0.5'), 'gzip')
  assert.equal(pick('br;q=0, gzip;q=0'), '')
  assert.equal(pick('deflate'), '')
  assert.equal(pickEncoding({ headers: {} }), '')
})

/* ---------- messages ---------- */
test('readMessage trims and cuts, and says what is wrong', () => {
  assert.deepEqual(readMessage({ text: '  hello  ', from: ' me ' }), { text: 'hello', from: 'me' })
  assert.deepEqual(readMessage({ text: 'hello', from: null }), { text: 'hello', from: '' })
  assert.deepEqual(readMessage({ text: 5 }), { problem: 'text must be a string' })
  assert.deepEqual(readMessage({ text: 'hello', from: 5 }), { problem: 'from must be a string' })
  assert.deepEqual(readMessage({ text: ' a ' }), { problem: 'The message is empty' })
  assert.equal(readMessage({ text: 'a'.repeat(3000) }).text.length, 2000)
})

test('cut never leaves half an emoji', () => {
  assert.equal(cut('ab😀', 3), 'ab')
  assert.equal(cut('ab😀', 4), 'ab😀')
  assert.ok(cut('lone \uD800 surrogate', 100).isWellFormed())
})

test('secondsUntilFree is 0 under the limit and counts down to the oldest time leaving the minute', () => {
  const now = 1_000_000
  assert.equal(secondsUntilFree([], 5, now), 0)
  assert.equal(secondsUntilFree([now - 1000, now], 5, now), 0)
  assert.equal(secondsUntilFree([now - 20_000, now - 10, now], 3, now), 40)
  assert.equal(secondsUntilFree([now - 59_999, now], 2, now), 1) // never 0 while it is still full
})

test('withIds keeps ids, makes steady ones for old messages and skips things that are not messages', () => {
  const old = { text: 'same', from: '', at: '2026-01-01' }
  const list = withIds([{ id: 'kept', text: 'x' }, old, old, null, 'junk'])
  assert.equal(list.length, 3)
  assert.equal(list[0].id, 'kept')
  assert.match(list[1].id, /^old-[0-9a-f]{16}$/)
  assert.notEqual(list[1].id, list[2].id)
  assert.deepEqual(withIds([{ id: 'kept', text: 'x' }, old, old]), list)
})

/* ---------- router ---------- */
const routes = [
  ['GET', '/things', 'list'],
  ['POST', '/things', 'add'],
  ['DELETE', '/things/:id', 'remove'],
]

test('findRoute finds the handler and hands over the last part of the path', () => {
  assert.deepEqual(findRoute(routes, 'GET', '/things'), { handler: 'list', param: '' })
  assert.deepEqual(findRoute(routes, 'POST', '/things'), { handler: 'add', param: '' })
  assert.deepEqual(findRoute(routes, 'DELETE', '/things/42'), { handler: 'remove', param: '42' })
  // the part is passed on as it came, slashes and percent signs included
  assert.deepEqual(findRoute(routes, 'DELETE', '/things/a/b%20c'), { handler: 'remove', param: 'a/b%20c' })
  assert.deepEqual(findRoute(routes, 'DELETE', '/things/'), { handler: 'remove', param: '' })
})

test('findRoute lists the allowed methods for a known path, and gives null for an unknown one', () => {
  assert.deepEqual(findRoute(routes, 'PUT', '/things'), { allow: 'GET, HEAD, POST' })
  assert.deepEqual(findRoute(routes, 'GET', '/things/42'), { allow: 'DELETE' })
  assert.equal(findRoute(routes, 'GET', '/other'), null)
  assert.equal(findRoute(routes, 'GET', '/thingsandmore'), null)
})

/* ---------- static files ---------- */
const dist = path.resolve('/srv/site/dist')

test('locate keeps every path inside dist', () => {
  const script = { file: path.join(dist, 'assets', 'app.js'), clean: path.normalize('/assets/app.js') }
  assert.deepEqual(locate('/assets/app.js', dist), script)
  assert.equal(locate('/', dist).file, path.join(dist, path.sep))
  const climbing = [
    '/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/..%2f..%2fsecret.txt', '/a/../../../etc/passwd',
  ]
  for (const tried of climbing) {
    const found = locate(tried, dist)
    assert.ok(found.refuse || found.file.startsWith(dist + path.sep), tried)
  }
  assert.deepEqual(locate('/%E0%A4%A', dist), { refuse: [400, 'Bad request'] })
  assert.deepEqual(locate('/a%00b.js', dist), { refuse: [400, 'Bad request'] })
  assert.deepEqual(locate('/.env', dist), { refuse: [404, 'Not found'] })
  assert.deepEqual(locate('/assets/.git/config', dist), { refuse: [404, 'Not found'] })
})

test('cacheControl: assets a year, the page never, music a day, the rest an hour', () => {
  const rule = (...parts) => cacheControl(path.join(dist, ...parts), dist)
  assert.equal(rule('assets', 'app-abc123.js'), 'public, max-age=31536000, immutable')
  assert.equal(rule('index.html'), 'no-cache')
  assert.equal(rule('music', 'song.m4a'), 'public, max-age=86400')
  assert.equal(rule('resume.pdf'), 'public, max-age=3600')
  // a file that only starts with the folder's name is not in the folder
  assert.equal(rule('assets-old.js'), 'public, max-age=3600')
  assert.equal(rule('music.txt'), 'public, max-age=3600')
})

test('parseRange reads the three kinds of range and refuses the impossible ones', () => {
  assert.deepEqual(parseRange('bytes=0-99', 5000), { start: 0, end: 99 })
  assert.deepEqual(parseRange('bytes=4000-', 5000), { start: 4000, end: 4999 })
  assert.deepEqual(parseRange('bytes=-10', 5000), { start: 4990, end: 4999 })
  assert.deepEqual(parseRange('bytes=-9999', 5000), { start: 0, end: 4999 })
  assert.deepEqual(parseRange('bytes=10-99999', 5000), { start: 10, end: 4999 })
  assert.deepEqual(parseRange('BYTES=0-0', 5000), { start: 0, end: 0 })
  for (const bad of ['bytes=5000-', 'bytes=9000-9999', 'bytes=50-10', 'bytes=-0', 'bytes=0-0']) {
    assert.equal(parseRange(bad, bad === 'bytes=0-0' ? 0 : 5000), 'bad', bad)
  }
  // anything I do not understand means "send the whole file"
  for (const odd of [undefined, '', 'bytes=-', 'bytes=0-1,5-6', 'lines=0-5', 'bytes=a-b']) {
    assert.equal(parseRange(odd, 5000), null, String(odd))
  }
})
