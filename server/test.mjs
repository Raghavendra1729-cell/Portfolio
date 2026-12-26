// Tests for the whole backend, from the outside. Run them with: npm test
// (The tests for single functions are in server/test/units.mjs.)
//
// Nothing here touches the real site, the real data or the real GitHub.
// I make a small fake dist/ folder and a fake GitHub in a temp folder, then start
// the server twice on free ports:
//   server A  has an ADMIN_TOKEN and TRUST_PROXY=1 (like on Hugging Face)
//   server B  has no ADMIN_TOKEN and no TRUST_PROXY
//   server C  has a short request timeout, for the slow request and the shutdown tests
//   server D  has an ADMIN_TOKEN, a 1.5 second lock window for wrong tokens, and starts with
//             old messages (no ids) and bad saved content already on disk
//   server E  starts with broken files on disk, emails messages to a fake resend.com, and has
//             a GitHub budget of only 4 calls an hour
//   server F  is only for the "shutdown with a request still running" test

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer, request } from 'node:http'
import { connect } from 'node:net'
import { mkdtemp, mkdir, writeFile, readFile, readdir, chmod, rm } from 'node:fs/promises'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const serverFile = path.join(serverDir, 'index.mjs')
const TOKEN = 'test-token-that-is-long-enough'
const auth = { Authorization: `Bearer ${TOKEN}` }
const json = { 'Content-Type': 'application/json' }

const PAGE = '<!doctype html><title>test page</title><div id="root"></div>'
const BIG_JS = 'console.log("hello from the test bundle");\n'.repeat(200)
const SONG = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251))
const SECRET = 'this file is outside dist and must never be served'

let tmp, A, B, C, D, E, F, fake, fakeUrl
const githubHits = []
const emails = [] // what the fake resend.com got

// Starts the server as its own process and waits for the line that says which port it got.
function start(env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [serverFile], { env: { PATH: process.env.PATH, PORT: '0', HOST: '127.0.0.1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stderr.on('data', (d) => { out += d })
    child.stdout.on('data', (d) => {
      out += d
      const m = /localhost:(\d+)/.exec(out)
      if (m) resolve({ child, url: `http://127.0.0.1:${m[1]}`, port: Number(m[1]), log: () => out })
    })
    child.on('exit', (code) => reject(new Error(`server stopped early with code ${code}\n${out}`)))
  })
}

// fetch tidies up paths like /../x before sending them, so for those tests I use
// node:http directly. It sends the path exactly as written.
function raw(base, pathname, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(base)
    const req = request({ host: u.hostname, port: u.port, path: pathname, method, headers }, (res) => {
      const parts = []
      res.on('data', (c) => parts.push(c))
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(parts) }))
    })
    req.on('error', reject)
    req.end(body)
  })
}
// a project that passes every check
const goodProject = {
  id: 'p1', title: 'P', line: 'One line', year: '2026', tags: ['a'], detail: 'Details', stats: ['s1', 's2'],
  links: [{ label: 'Code', href: 'https://github.com/x/y' }], repo: 'y', viz: 'server',
}
// a coding site row that passes every check
const goodStanding = {
  site: 'Codeforces', href: 'https://example.com/me', title: 'Pupil', rating: 1200, max: 1300,
  solved: 0, top: 0, history: [800, 1200],
}
const post = (base, body, headers = {}) => fetch(base + '/api/messages', { method: 'POST', headers: { ...json, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
const put = (base, body, headers = auth) => fetch(base + '/api/content', { method: 'PUT', headers: { ...json, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })

before(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), 'portfolio-test-'))
  const dist = path.join(tmp, 'dist')
  await mkdir(path.join(dist, 'assets'), { recursive: true })
  await mkdir(path.join(dist, 'music'), { recursive: true })
  await writeFile(path.join(dist, 'index.html'), PAGE)
  await writeFile(path.join(dist, 'assets', 'app-abc123.js'), BIG_JS)
  await writeFile(path.join(dist, 'music', 'song.m4a'), SONG)
  await writeFile(path.join(dist, 'resume.pdf'), '%PDF-1.4 fake')
  await writeFile(path.join(dist, '.env'), 'HIDDEN=1')
  // the real robots.txt, copied the same way vite copies public/ into dist/
  await writeFile(path.join(dist, 'robots.txt'), await readFile(path.join(serverDir, '..', 'public', 'robots.txt')))
  await writeFile(path.join(tmp, 'secret.txt'), SECRET)

  // a fake GitHub that knows one user ("someone") with one repo ("good"). It also plays the
  // coding sites: CodeChef sends a nonsense rating and AtCoder is not there at all.
  fake = createServer((req, res) => {
    if (req.url === '/emails') {
      const parts = []
      req.on('data', (c) => parts.push(c))
      req.on('end', () => { emails.push(JSON.parse(Buffer.concat(parts).toString())); res.writeHead(200, json); res.end('{"id":"1"}') })
      return
    }
    githubHits.push(req.url)
    if (req.url.startsWith('/repos/someone/broken')) { res.writeHead(500, json); return res.end('{}') }
    const answers = {
      '/repos/someone/good': { name: 'good', html_url: 'https://example.com/good', language: 'C++', stargazers_count: 3, pushed_at: '2026-01-01T00:00:00Z' },
      '/repos/someone/good/commits?per_page=15': [{ commit: { message: 'first line\nsecond line', author: { date: '2026-01-01T00:00:00Z' } }, html_url: 'https://example.com/c1' }],
      '/users/someone': { public_repos: 7 },
      '/api/user.info?handles=Raghav1729420': { result: [{ rating: 1200, maxRating: 1300, rank: 'pupil' }] },
      '/api/user.rating?handle=Raghav1729420': { result: [{ newRating: 800 }, { newRating: 1200 }] },
      '/graphql': {
        data: {
          matchedUser: { submitStatsGlobal: { acSubmissionNum: [{ difficulty: 'All', count: 12 }] } },
          userContestRanking: { rating: 1600.6, topPercentage: 20.5, badge: null },
          userContestRankingHistory: [{ attended: false, rating: 1500 }, { attended: true, rating: 1600.6 }],
        },
      },
      '/users/raghav1729420': { page: 'var all_rating = [{"rating":"99999"}];' },
    }
    const body = answers[req.url] || (req.url.startsWith('/search/issues') ? { items: [{ title: 'Fix a bug', repository_url: 'https://api.github.com/repos/org/tool', closed_at: '2026-02-03T10:00:00Z', html_url: 'https://example.com/pr1' }] } : null)
    res.writeHead(body ? 200 : 404, json)
    res.end(JSON.stringify(body || { message: 'Not Found' }))
  })
  await new Promise((r) => fake.listen(0, '127.0.0.1', r))
  fakeUrl = `http://127.0.0.1:${fake.address().port}`

  const shared = {
    DIST_DIR: dist, GITHUB_API: fakeUrl, GITHUB_USER: 'someone',
    CODEFORCES_API: fakeUrl, LEETCODE_API: fakeUrl, ATCODER_API: fakeUrl, CODECHEF_URL: fakeUrl,
  }
  A = await start({ ...shared, DATA_DIR: path.join(tmp, 'data-a'), ADMIN_TOKEN: TOKEN, TRUST_PROXY: '1', REPOS: 'good, gone,broken' })
  B = await start({ ...shared, DATA_DIR: path.join(tmp, 'data-b') })
  C = await start({ ...shared, DATA_DIR: path.join(tmp, 'data-c'), REQUEST_TIMEOUT_MS: '1000' })

  // server D starts with files written before message ids and content checks existed
  const dataD = path.join(tmp, 'data-d')
  await mkdir(dataD, { recursive: true })
  await writeFile(path.join(dataD, 'messages.json'), JSON.stringify([
    { text: 'old one', from: 'a', at: '2026-01-01T00:00:00.000Z' },
    { text: 'old two', from: '', at: '2026-01-02T00:00:00.000Z' },
    { text: 'old two', from: '', at: '2026-01-02T00:00:00.000Z' }, // the same words twice must still get two ids
  ]))
  await writeFile(path.join(dataD, 'content.json'), JSON.stringify({ roles: ['fine'], projects: 'hello', cover: ['only one line'], hacked: true }))
  D = await start({ ...shared, DATA_DIR: dataD, ADMIN_TOKEN: TOKEN, TRUST_PROXY: '1', ADMIN_LOCK_MS: '1500' })

  // server E starts with a messages.json that is not JSON and a content.json of the wrong shape
  const dataE = path.join(tmp, 'data-e')
  await mkdir(dataE, { recursive: true })
  await writeFile(path.join(dataE, 'messages.json'), '[{"text": "half a file')
  await writeFile(path.join(dataE, 'content.json'), '["not", "an", "object"]')
  E = await start({
    ...shared, DATA_DIR: dataE, ADMIN_TOKEN: TOKEN, REPOS: 'good,other', GITHUB_CAP: '4',
    RESEND_API: fakeUrl, RESEND_API_KEY: 'test-key', NOTIFY_EMAIL: 'me@example.com',
  })
  F = await start({ ...shared, DATA_DIR: path.join(tmp, 'data-f') })
})

after(async () => {
  for (const s of [A, B, C, D, E, F]) if (s && s.child.exitCode === null) s.child.kill('SIGKILL')
  if (fake) fake.close()
  if (tmp) {
    await chmod(path.join(tmp, 'data-e'), 0o755).catch(() => {}) // the read-only test may have failed half way
    await rm(tmp, { recursive: true, force: true })
  }
})

/* ---------- health ---------- */
test('GET /health says ok', async () => {
  const r = await fetch(A.url + '/health')
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { ok: true })
})

/* ---------- the site ---------- */
test('GET / gives the page with the safety headers', async () => {
  const r = await fetch(A.url + '/')
  assert.equal(r.status, 200)
  assert.match(r.headers.get('content-type'), /text\/html/)
  assert.equal(await r.text(), PAGE)
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
  // the page must still be allowed inside the Hugging Face iframe
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors .*https:\/\/huggingface\.co/)
  assert.equal(r.headers.get('x-frame-options'), null)
})

test('a page of the app (no file extension) falls back to index.html', async () => {
  const r = await fetch(A.url + '/admin')
  assert.equal(r.status, 200)
  assert.equal(await r.text(), PAGE)
})

test('a missing file with an extension is a 404', async () => {
  assert.equal((await fetch(A.url + '/nope.js')).status, 404)
})

test('HEAD gives the headers and no body', async () => {
  for (const p of ['/', '/music/song.m4a', '/health', '/api/content']) {
    const r = await raw(A.url, p, { method: 'HEAD' })
    assert.equal(r.status, 200, p)
    assert.equal(r.body.length, 0, p)
    assert.ok(Number(r.headers['content-length']) > 0, p)
  }
})

test('files in assets/ are cached for a long time, the page is not', async () => {
  assert.match((await fetch(A.url + '/assets/app-abc123.js')).headers.get('cache-control'), /immutable/)
  assert.equal((await fetch(A.url + '/')).headers.get('cache-control'), 'no-cache')
})

test('text files are sent with brotli or gzip when the browser accepts it', async () => {
  const br = await raw(A.url, '/assets/app-abc123.js', { headers: { 'Accept-Encoding': 'gzip, br' } })
  assert.equal(br.headers['content-encoding'], 'br')
  assert.equal(br.headers.vary, 'Accept-Encoding')
  assert.ok(br.body.length < BIG_JS.length / 4)
  assert.equal(brotliDecompressSync(br.body).toString(), BIG_JS)

  const gz = await raw(A.url, '/assets/app-abc123.js', { headers: { 'Accept-Encoding': 'gzip' } })
  assert.equal(gz.headers['content-encoding'], 'gzip')
  assert.equal(gunzipSync(gz.body).toString(), BIG_JS)

  const plain = await raw(A.url, '/assets/app-abc123.js', { headers: { 'Accept-Encoding': 'br;q=0' } })
  assert.equal(plain.headers['content-encoding'], undefined)
  assert.equal(plain.body.toString(), BIG_JS)

  // music is already compressed, so it is left alone
  const song = await raw(A.url, '/music/song.m4a', { headers: { 'Accept-Encoding': 'gzip, br' } })
  assert.equal(song.headers['content-encoding'], undefined)
  assert.equal(song.headers['content-type'], 'audio/mp4')
})

test('a file the browser already has gets 304', async () => {
  const first = await raw(A.url, '/resume.pdf')
  assert.equal(first.status, 200)
  assert.equal(first.headers['content-type'], 'application/pdf')
  const again = await raw(A.url, '/resume.pdf', { headers: { 'If-None-Match': first.headers.etag } })
  assert.equal(again.status, 304)
  assert.equal(again.body.length, 0)
})

test('path traversal never gets out of dist', async () => {
  const tries = ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/%2e%2e%2fsecret.txt', '/assets/..%2f..%2fsecret.txt', '/..%5csecret.txt', '/music/../../secret.txt', '/..%2f..%2f..%2f..%2f..%2f..%2fetc/passwd']
  for (const p of tries) {
    const r = await raw(A.url, p)
    // a path with no file extension may get the page of the app, and that is fine.
    // What matters is that nothing from outside dist comes back.
    if (r.status === 200) assert.equal(r.body.toString(), PAGE, p)
    else assert.ok([400, 403, 404].includes(r.status), `${p} gave ${r.status}`)
    assert.ok(!r.body.toString().includes(SECRET), p)
    assert.ok(!r.body.toString().includes('root:'), p)
  }
})

test('a broken percent-encoding gives 400, not 500', async () => {
  for (const p of ['/%E0%A4%A', '/%', '/abc%zz', '/a%00b.js']) assert.equal((await raw(A.url, p)).status, 400, p)
})

test('odd request paths do not crash the server', async () => {
  assert.equal((await raw(A.url, '//')).status, 200)
  assert.equal((await raw(A.url, '/.env')).status, 404)
  assert.equal((await fetch(A.url + '/health')).status, 200)
})

test('Range requests work on the music files', async () => {
  const whole = await raw(A.url, '/music/song.m4a')
  assert.equal(whole.status, 200)
  assert.equal(whole.headers['accept-ranges'], 'bytes')
  assert.ok(whole.body.equals(SONG))

  const part = await raw(A.url, '/music/song.m4a', { headers: { Range: 'bytes=0-99' } })
  assert.equal(part.status, 206)
  assert.equal(part.headers['content-range'], 'bytes 0-99/5000')
  assert.equal(part.headers['content-length'], '100')
  assert.ok(part.body.equals(SONG.subarray(0, 100)))

  const rest = await raw(A.url, '/music/song.m4a', { headers: { Range: 'bytes=4000-' } })
  assert.equal(rest.status, 206)
  assert.equal(rest.headers['content-range'], 'bytes 4000-4999/5000')
  assert.ok(rest.body.equals(SONG.subarray(4000)))

  const tail = await raw(A.url, '/music/song.m4a', { headers: { Range: 'bytes=-10' } })
  assert.equal(tail.status, 206)
  assert.ok(tail.body.equals(SONG.subarray(4990)))

  // Safari starts with this one
  const probe = await raw(A.url, '/music/song.m4a', { headers: { Range: 'bytes=0-1' } })
  assert.equal(probe.status, 206)
  assert.equal(probe.body.length, 2)

  const past = await raw(A.url, '/music/song.m4a', { headers: { Range: 'bytes=9000-9999' } })
  assert.equal(past.status, 416)
  assert.equal(past.headers['content-range'], 'bytes */5000')
})

test('POST to a page is not allowed', async () => {
  assert.equal((await fetch(A.url + '/', { method: 'POST' })).status, 405)
})

/* ---------- content ---------- */
test('GET /api/content starts empty', async () => {
  const r = await fetch(A.url + '/api/content')
  assert.equal(r.status, 200)
  assert.match(r.headers.get('content-type'), /application\/json/)
  assert.deepEqual(await r.json(), {})
})

test('PUT /api/content needs the right token', async () => {
  const none = await put(A.url, { bio: 'x' }, {})
  assert.equal(none.status, 401)
  assert.ok((await none.json()).error)
  assert.equal((await put(A.url, { bio: 'x' }, { Authorization: 'Bearer wrong-token' })).status, 401)
  assert.deepEqual(await (await fetch(A.url + '/api/content')).json(), {})
})

test('PUT /api/content rejects an unknown section', async () => {
  const r = await put(A.url, { hacked: true })
  assert.equal(r.status, 400)
  assert.match((await r.json()).error, /Unknown section: hacked/)
})

test('PUT /api/content rejects a body that is not a JSON object', async () => {
  for (const body of ['{not json', 'null', '[1,2]', '"text"']) assert.equal((await put(A.url, body)).status, 400, body)
})

test('PUT /api/content rejects a body that is too big', async () => {
  const r = await put(A.url, { bio: 'a'.repeat(300_000) })
  assert.equal(r.status, 413)
  assert.equal((await fetch(A.url + '/health')).status, 200)
})

test('PUT /api/content saves, merges and removes sections', async () => {
  const one = await put(A.url, { bio: ['hello'] })
  assert.equal(one.status, 200)
  assert.deepEqual(await one.json(), { bio: ['hello'] })
  assert.deepEqual(await (await put(A.url, { roles: ['a', 'b'] })).json(), { bio: ['hello'], roles: ['a', 'b'] })
  assert.deepEqual(await (await fetch(A.url + '/api/content')).json(), { bio: ['hello'], roles: ['a', 'b'] })
  // it is really on disk, in DATA_DIR
  assert.deepEqual(JSON.parse(await readFile(path.join(tmp, 'data-a', 'content.json'), 'utf8')), { bio: ['hello'], roles: ['a', 'b'] })
  // null puts a section back to the built-in version
  assert.deepEqual(await (await put(A.url, { bio: null })).json(), { roles: ['a', 'b'] })
})

test('a big JSON answer is compressed', async () => {
  await put(A.url, { facts: [['label', 'the same words again and again '.repeat(60)]] })
  const r = await raw(A.url, '/api/content', { headers: { 'Accept-Encoding': 'gzip' } })
  assert.equal(r.headers['content-encoding'], 'gzip')
  assert.equal(JSON.parse(gunzipSync(r.body).toString()).roles.length, 2)
  await put(A.url, { facts: null })
})

/* ---------- admin check ---------- */
test('GET /api/admin/check', async () => {
  const no = await fetch(A.url + '/api/admin/check')
  assert.equal(no.status, 401)
  assert.deepEqual(await no.json(), { ok: false, enabled: true })
  const wrong = await fetch(A.url + '/api/admin/check', { headers: { Authorization: 'Bearer nope' } })
  assert.equal(wrong.status, 401)
  const yes = await fetch(A.url + '/api/admin/check', { headers: auth })
  assert.equal(yes.status, 200)
  assert.deepEqual(await yes.json(), { ok: true, enabled: true })
})

/* ---------- messages ---------- */
test('POST /api/messages rejects an empty message and bad JSON', async () => {
  const ip = { 'X-Forwarded-For': '10.0.0.1' }
  const r = await post(A.url, { text: '  ' }, ip)
  assert.equal(r.status, 400)
  assert.deepEqual(await r.json(), { error: 'The message is empty' })
  assert.equal((await post(A.url, {}, ip)).status, 400)
  assert.equal((await post(A.url, '{oops', ip)).status, 400)
  assert.equal((await post(A.url, { text: 'a'.repeat(20_000) }, ip)).status, 413)
})

test('POST /api/messages saves, and only the admin can read them', async () => {
  const one = await post(A.url, { text: 'first message', from: 'me@example.com' }, { 'X-Forwarded-For': '10.0.0.2' })
  assert.equal(one.status, 201)
  assert.deepEqual(await one.json(), { ok: true })
  assert.equal((await post(A.url, { text: 'second message' }, { 'X-Forwarded-For': '10.0.0.2' })).status, 201)

  assert.equal((await fetch(A.url + '/api/messages')).status, 401)
  assert.equal((await fetch(A.url + '/api/messages', { headers: { Authorization: 'Bearer wrong' } })).status, 401)

  const list = await (await fetch(A.url + '/api/messages', { headers: auth })).json()
  assert.equal(list.length, 2)
  assert.equal(list[0].text, 'second message') // newest first
  assert.equal(list[1].text, 'first message')
  assert.equal(list[1].from, 'me@example.com')
  assert.ok(!Number.isNaN(Date.parse(list[1].at)))
})

test('messages sent at the same moment are all saved', async () => {
  const all = await Promise.all([1, 2, 3, 4].map((n) => post(A.url, { text: `together ${n}` }, { 'X-Forwarded-For': `10.0.1.${n}` })))
  assert.deepEqual(all.map((r) => r.status), [201, 201, 201, 201])
  const list = await (await fetch(A.url + '/api/messages', { headers: auth })).json()
  assert.equal(list.filter((m) => m.text.startsWith('together')).length, 4)
})

test('the sixth message in a minute from one address gets 429', async () => {
  const ip = { 'X-Forwarded-For': '10.0.2.1' }
  for (let i = 0; i < 5; i++) assert.equal((await post(A.url, { text: 'hello ' + i }, ip)).status, 201)
  const sixth = await post(A.url, { text: 'one too many' }, ip)
  assert.equal(sixth.status, 429)
  assert.ok((await sixth.json()).error)
  // another visitor is not affected
  assert.equal((await post(A.url, { text: 'someone else' }, { 'X-Forwarded-For': '10.0.2.2' })).status, 201)
  // The proxy adds the real address at the end of the header. Typing a made-up
  // address at the start must not get around the limit.
  assert.equal((await post(A.url, { text: 'sneaky' }, { 'X-Forwarded-For': '1.2.3.4, 10.0.2.1' })).status, 429)
})

/* ---------- GitHub ---------- */
test('GET /api/repo/:name gives the repo and its commits, and caches them', async () => {
  const r = await fetch(A.url + '/api/repo/good')
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), {
    name: 'good', url: 'https://example.com/good', language: 'C++', stars: 3, pushed: '2026-01-01T00:00:00Z',
    commits: [{ message: 'first line', date: '2026-01-01T00:00:00Z', url: 'https://example.com/c1' }],
  })
  const before = githubHits.length
  assert.equal((await fetch(A.url + '/api/repo/good')).status, 200)
  assert.equal(githubHits.length, before)
})

test('GET /api/repo/:name: a bad name is 400, a name not on the list is 404 without asking GitHub', async () => {
  for (const name of ['bad%20name', 'a/b', 'a$b', 'x'.repeat(101)]) assert.equal((await raw(A.url, '/api/repo/' + name)).status, 400, name)
  const before = githubHits.length
  for (let i = 0; i < 20; i++) {
    const r = await fetch(A.url + '/api/repo/made-up-' + i)
    assert.equal(r.status, 404)
    assert.deepEqual(await r.json(), { error: 'That repo is not on this site' })
  }
  assert.equal(githubHits.length, before)
  // the list is not case sensitive, like GitHub
  assert.equal((await fetch(A.url + '/api/repo/GOOD')).status, 200)
})

test('GET /api/repo/:name: a repo GitHub does not have is 404, GitHub failing is 502', async () => {
  const gone = await fetch(A.url + '/api/repo/gone')
  assert.equal(gone.status, 404)
  assert.deepEqual(await gone.json(), { error: 'GitHub has no repo with that name' })
  const broken = await fetch(A.url + '/api/repo/broken')
  assert.equal(broken.status, 502)
  assert.deepEqual(await broken.json(), { error: 'GitHub did not answer' })
  // asking again right away must not hit GitHub again, and the answers stay the same
  const before = githubHits.length
  assert.equal((await fetch(A.url + '/api/repo/gone')).status, 404)
  assert.equal((await fetch(A.url + '/api/repo/broken')).status, 502)
  assert.equal(githubHits.length, before)
})

test('GET /api/repo/:name also allows the repos of a saved projects section', async () => {
  const before = githubHits.length
  assert.equal((await fetch(A.url + '/api/repo/extra')).status, 404)
  assert.equal(githubHits.length, before)
  assert.equal((await put(A.url, { projects: [{ ...goodProject, repo: 'extra' }] })).status, 200)
  // now it is asked for. The fake GitHub does not have it, so it is a 404 from GitHub.
  const r = await fetch(A.url + '/api/repo/extra')
  assert.deepEqual(await r.json(), { error: 'GitHub has no repo with that name' })
  assert.ok(githubHits.length > before)
  assert.equal((await put(A.url, { projects: null })).status, 200)
})

test('GitHub calls stop at the hourly budget, and the cached copy is still served', async () => {
  // E may make 4 calls an hour. One repo costs 2 calls, the summary costs 2.
  assert.equal((await fetch(E.url + '/api/repo/good')).status, 200)
  assert.equal((await fetch(E.url + '/api/github')).status, 200)
  const before = githubHits.length
  const r = await fetch(E.url + '/api/repo/other')
  assert.equal(r.status, 502)
  assert.equal(githubHits.length, before)
  assert.equal((await fetch(E.url + '/api/repo/good')).status, 200) // from the cache
})

test('GET /api/github gives the repo count and merged pull requests', async () => {
  const r = await fetch(A.url + '/api/github')
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { repos: 7, prs: [{ title: 'Fix a bug', repo: 'org/tool', date: '2026-02-03', url: 'https://example.com/pr1' }] })
})

test('GET /api/ratings gives the sites that work, leaves out the rest and caches the answer', async () => {
  const r = await fetch(A.url + '/api/ratings')
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), [
    { site: 'LeetCode', rating: 1601, history: [1601], title: '', solved: 12, top: 20.5, max: 1601 },
    { site: 'Codeforces', rating: 1200, history: [800, 1200], max: 1300, title: 'Pupil' },
  ])
  const before = githubHits.length
  assert.equal((await fetch(A.url + '/api/ratings')).status, 200)
  assert.equal(githubHits.length, before)
})

/* ---------- other ---------- */
test('an unknown /api route is a JSON 404', async () => {
  for (const [p, method] of [['/api/nope', 'GET'], ['/api/nope', 'POST'], ['/api', 'GET']]) {
    const r = await fetch(A.url + p, { method })
    if (p === '/api') { assert.equal(r.status, 200); continue } // "/api" alone is just a page of the app
    assert.equal(r.status, 404, p)
    assert.deepEqual(await r.json(), { error: 'No such route' })
  }
})

test('a known /api path with the wrong method is 405 with Allow', async () => {
  const cases = [
    ['/api/content', 'DELETE', 'GET, HEAD, PUT'], ['/api/content', 'POST', 'GET, HEAD, PUT'],
    ['/api/messages', 'PUT', 'GET, HEAD, POST'], ['/api/messages/1', 'GET', 'DELETE'],
    ['/api/admin/check', 'POST', 'GET, HEAD'], ['/api/github', 'DELETE', 'GET, HEAD'], ['/api/repo/good', 'PUT', 'GET, HEAD'],
  ]
  for (const [p, method, allow] of cases) {
    const r = await fetch(A.url + p, { method })
    assert.equal(r.status, 405, `${method} ${p}`)
    assert.equal(r.headers.get('allow'), allow, `${method} ${p}`)
    assert.deepEqual(await r.json(), { error: 'Method not allowed' })
  }
})

test('/health answers GET, HEAD and /health/, and 405 for other methods', async () => {
  assert.equal((await fetch(A.url + '/health/')).status, 200)
  assert.equal((await raw(A.url, '/health', { method: 'HEAD' })).status, 200)
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const r = await fetch(A.url + '/health', { method })
    assert.equal(r.status, 405, method)
    assert.equal(r.headers.get('allow'), 'GET, HEAD')
  }
})

/* ---------- production headers, robots.txt and caching ---------- */
test('every answer has Permissions-Policy and COOP, and the Hugging Face iframe is still allowed', async () => {
  for (const p of ['/', '/admin', '/api/content', '/health', '/nope.js']) {
    const r = await fetch(A.url + p)
    const policy = r.headers.get('permissions-policy')
    for (const f of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) assert.match(policy, new RegExp(`${f}=\\(\\)`), p)
    assert.equal(r.headers.get('cross-origin-opener-policy'), 'same-origin', p)
    assert.match(r.headers.get('content-security-policy'), /frame-ancestors .*https:\/\/huggingface\.co/, p)
    // these two would stop the page from loading inside the iframe, so they must stay off
    assert.equal(r.headers.get('x-frame-options'), null, p)
    assert.equal(r.headers.get('cross-origin-embedder-policy'), null, p)
  }
})

test('GET /robots.txt allows the site and blocks /admin and /api/', async () => {
  const r = await fetch(A.url + '/robots.txt')
  assert.equal(r.status, 200)
  assert.match(r.headers.get('content-type'), /text\/plain/)
  const text = await r.text()
  assert.match(text, /^User-agent: \*$/m)
  assert.match(text, /^Allow: \/$/m)
  assert.match(text, /^Disallow: \/admin$/m)
  assert.match(text, /^Disallow: \/api\/$/m)
})

test('/admin says noindex, the rest of the site does not', async () => {
  for (const p of ['/admin', '/admin/', '/admin/anything']) assert.equal((await fetch(A.url + p)).headers.get('x-robots-tag'), 'noindex', p)
  for (const p of ['/', '/robots.txt', '/administrator']) assert.equal((await fetch(A.url + p)).headers.get('x-robots-tag'), null, p)
})

test('the page is always checked again, so a new build shows up at once', async () => {
  const file = path.join(tmp, 'dist', 'index.html')
  const first = await raw(A.url, '/')
  assert.equal(first.headers['cache-control'], 'no-cache')
  assert.ok(first.headers.etag)
  assert.equal((await raw(A.url, '/', { headers: { 'If-None-Match': first.headers.etag } })).status, 304)
  // /admin is the same page, so it gets the same rules
  assert.equal((await raw(A.url, '/admin')).headers['cache-control'], 'no-cache')
  // a new build changes the file, so the old ETag no longer matches and the new page comes back
  await writeFile(file, PAGE + '<!-- new build -->')
  try {
    const next = await raw(A.url, '/', { headers: { 'If-None-Match': first.headers.etag } })
    assert.equal(next.status, 200)
    assert.match(next.body.toString(), /new build/)
    assert.notEqual(next.headers.etag, first.headers.etag)
  } finally {
    await writeFile(file, PAGE)
  }
  // hashed files never change, so the browser keeps them for a year without asking
  assert.equal((await fetch(A.url + '/assets/app-abc123.js')).headers.get('cache-control'), 'public, max-age=31536000, immutable')
})

/* ---------- content checks ---------- */

test('PUT /api/content rejects bad shapes and names the section and the field', async () => {
  const before = await (await fetch(A.url + '/api/content')).json()
  const cases = [
    [{ projects: 'hello' }, /^projects must be a list$/],
    [{ projects: [{ ...goodProject, links: undefined }] }, /^projects\[0\]\.links is missing$/],
    [{ projects: [goodProject, { ...goodProject, links: [{ label: 'x' }] }] }, /^projects\[1\]\.links\[0\]\.href is missing$/],
    [{ projects: [{ ...goodProject, viz: 'rocket' }] }, /^projects\[0\]\.viz must be one of: server, voice, agent, tokens, pipeline, search, gateway$/],
    [{ projects: [{ ...goodProject, tags: 'a, b' }] }, /^projects\[0\]\.tags must be a list$/],
    [{ projects: [{ ...goodProject, links: [{ label: 'x', href: 'javascript:alert(1)' }] }] }, /^projects\[0\]\.links\[0\]\.href must be a link/],
    [{ projects: [null] }, /^projects\[0\] must be an object$/],
    [{ profile: 'me' }, /^profile must be an object$/],
    [{ profile: { github: 'javascript:alert(1)' } }, /^profile\.github must be a link/],
    [{ profile: { name: 5 } }, /^profile\.name must be text$/],
    [{ profile: { email: 'not an email' } }, /^profile\.email must be an email address/],
    [{ profile: { email: 'a@b.c<script>' } }, /^profile\.email must be an email address/],
    [{ profile: { resume: '//evil.example/x.pdf' } }, /^profile\.resume must be a link/],
    [{ profile: { resume: '/\\evil.example/x.pdf' } }, /^profile\.resume must be a link/],
    [{ moreProjects: [{ title: 't', line: 'l', stack: 's', href: '//evil.example' }] }, /^moreProjects\[0\]\.href must be a link/],
    [{ bio: ['x'.repeat(2001)] }, /^bio\[0\] is longer than 2000 characters$/],
    [{ profile: { github: 'https://github.com/' + 'x'.repeat(500) } }, /^profile\.github is longer than 500 characters$/],
    [{ roles: Array(101).fill('r') }, /^roles has more than 100 items$/],
    [{ roles: ['a', 3] }, /^roles\[1\] must be text$/],
    [{ cover: ['one line'] }, /^cover needs two lines/],
    [{ cover: ['one', '  '] }, /^cover needs two lines/],
    [{ bio: {} }, /^bio must be a list$/],
    [{ experience: [{ role: 'r', place: 'p', when: 'w', points: 'x' }] }, /^experience\[0\]\.points must be a list$/],
    [{ achievements: [{ big: '1', small: 's', back: 'b' }] }, /^achievements\[0\]\.image is missing$/],
    [{ achievements: [{ big: '1', small: 's', back: 'b', image: 'data:image/png;base64,xx' }] }, /^achievements\[0\]\.image must be a link/],
    [{ skillRows: [{ group: 'g', keys: [{ key: 'k', name: 'n' }] }] }, /^skillRows\[0\]\.keys\[0\]\.note is missing$/],
    [{ spaceKey: [] }, /^spaceKey must be an object$/],
    [{ moreProjects: [{ title: 't', line: 'l', stack: 's', href: ' javascript:alert(1)' }] }, /^moreProjects\[0\]\.href must be a link/],
    [{ cp: [{ ...goodStanding, href: 'JaVaScRiPt:alert(1)' }] }, /^cp\[0\]\.href must be a link/],
    [{ cp: [{ ...goodStanding, rating: '1500' }] }, /^cp\[0\]\.rating must be a number/],
    [{ cp: [{ ...goodStanding, history: [1, null] }] }, /^cp\[0\]\.history\[1\] must be a number/],
    [{ facts: [['only one']] }, /^facts\[0\] must be a pair/],
    [{ facts: ['not a pair'] }, /^facts\[0\] must be a list$/],
    // one good and one bad section in the same save: nothing is written
    [{ roles: ['saved?'], projects: 'hello' }, /^projects must be a list$/],
  ]
  for (const [body, error] of cases) {
    const r = await put(A.url, body)
    assert.equal(r.status, 400, JSON.stringify(body))
    assert.match((await r.json()).error, error, JSON.stringify(body))
  }
  assert.deepEqual(await (await fetch(A.url + '/api/content')).json(), before)
})

test('PUT /api/content accepts good content, an empty link where the page allows one, and null', async () => {
  const body = {
    projects: [goodProject],
    cp: [{ ...goodStanding, href: '' }],
    profile: { resume: '/resume.pdf', email: 'me@example.com', photoHover: '' },
    moreProjects: [{ title: 't', line: 'l', stack: 's', href: 'mailto:me@example.com' }],
    achievements: [{ big: '1', small: 's', back: 'b', image: '' }],
  }
  const r = await put(A.url, body)
  assert.equal(r.status, 200)
  assert.deepEqual((await r.json()).projects, body.projects) // the PUT answer is the clean content too
  const saved = await (await fetch(A.url + '/api/content')).json()
  for (const k of Object.keys(body)) assert.deepEqual(saved[k], body[k], k)
  const reset = await put(A.url, Object.fromEntries(Object.keys(body).map((k) => [k, null])))
  assert.equal(reset.status, 200)
  const left = await reset.json()
  for (const k of Object.keys(body)) assert.equal(k in left, false, k)
})

test('the built-in content in src/data.ts passes the server checks', async (t) => {
  let content
  try { ({ content } = await import('../src/data.ts')) } catch { return t.skip('this Node cannot load .ts files') }
  // every section the admin page shows must have a check on the server, or it could never be saved
  const r = await put(A.url, content)
  assert.equal(r.status, 200, (await r.clone().json()).error)
  assert.equal((await put(A.url, Object.fromEntries(Object.keys(content).map((k) => [k, null])))).status, 200)
})

test('bad sections saved before the checks existed are left out of GET /api/content', async () => {
  assert.deepEqual(await (await fetch(D.url + '/api/content')).json(), { roles: ['fine'] })
})

/* ---------- deleting messages ---------- */
const del = (base, id, headers = auth) => fetch(`${base}/api/messages/${encodeURIComponent(id)}`, { method: 'DELETE', headers })
const messages = async (base) => (await fetch(base + '/api/messages', { headers: auth })).json()

test('every message gets its own id', async () => {
  assert.equal((await post(A.url, { text: 'has an id' }, { 'X-Forwarded-For': '10.0.3.1' })).status, 201)
  const list = await messages(A.url)
  assert.ok(list.every((m) => typeof m.id === 'string' && m.id.length > 0))
  assert.equal(new Set(list.map((m) => m.id)).size, list.length)
})

test('DELETE /api/messages/:id needs the token, deletes one message and 404s an unknown id', async () => {
  assert.equal((await post(A.url, { text: 'delete me' }, { 'X-Forwarded-For': '10.0.3.2' })).status, 201)
  const list = await messages(A.url)
  const target = list.find((m) => m.text === 'delete me')
  assert.equal((await del(A.url, target.id, {})).status, 401)
  assert.equal((await del(A.url, target.id, { Authorization: 'Bearer wrong', 'X-Forwarded-For': '10.0.3.3' })).status, 401)

  const r = await del(A.url, target.id)
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { ok: true, left: list.length - 1 })
  const after = await messages(A.url)
  assert.equal(after.length, list.length - 1)
  assert.ok(!after.some((m) => m.id === target.id))

  const again = await del(A.url, target.id)
  assert.equal(again.status, 404)
  assert.ok((await again.json()).error)
  for (const id of ['', 'no-such-id', '%E0%A4%A']) assert.equal((await raw(A.url, '/api/messages/' + id, { method: 'DELETE', headers: auth })).status, 404, id)
  assert.equal((await messages(A.url)).length, list.length - 1)
})

test('a delete and a new message at the same moment both happen', async () => {
  const list = await messages(A.url)
  const [d, p] = await Promise.all([del(A.url, list[0].id), post(A.url, { text: 'arrived while deleting' }, { 'X-Forwarded-For': '10.0.3.4' })])
  assert.equal(d.status, 200)
  assert.equal(p.status, 201)
  const after = await messages(A.url)
  assert.equal(after.length, list.length)
  assert.ok(!after.some((m) => m.id === list[0].id))
  assert.ok(after.some((m) => m.text === 'arrived while deleting'))
})

test('old messages without an id can be listed and deleted, and their ids stay the same', async () => {
  const one = await messages(D.url)
  assert.equal(one.length, 3)
  assert.equal(new Set(one.map((m) => m.id)).size, 3) // the two identical messages get different ids
  assert.deepEqual((await messages(D.url)).map((m) => m.id), one.map((m) => m.id))

  const oldOne = one.find((m) => m.text === 'old one')
  const r = await del(D.url, oldOne.id)
  assert.equal(r.status, 200)
  assert.equal((await r.json()).left, 2)
  const two = await messages(D.url)
  assert.deepEqual(two.map((m) => m.id), one.filter((m) => m.id !== oldOne.id).map((m) => m.id))
  // the ids are on disk now
  const disk = JSON.parse(await readFile(path.join(tmp, 'data-d', 'messages.json'), 'utf8'))
  assert.deepEqual(disk.map((m) => m.id).reverse(), two.map((m) => m.id))

  assert.equal((await del(D.url, two[0].id)).status, 200)
  assert.deepEqual((await messages(D.url)).map((m) => m.id), [two[1].id])
})

/* ---------- wrong admin tokens ---------- */
const as = (ip, token = TOKEN) => ({ Authorization: `Bearer ${token}`, 'X-Forwarded-For': ip })
const check = (base, headers) => fetch(base + '/api/admin/check', { headers })

test('after 10 wrong tokens an address gets 429 on every admin route, even with the right token', async () => {
  const ip = '10.0.4.1'
  // no token at all is not a guess, so it is not counted
  for (let i = 0; i < 12; i++) assert.equal((await check(A.url, { 'X-Forwarded-For': ip })).status, 401)
  for (let i = 0; i < 10; i++) assert.equal((await check(A.url, as(ip, 'guess-' + i))).status, 401, 'guess ' + i)

  const right = await check(A.url, as(ip))
  assert.equal(right.status, 429)
  const wait = Number(right.headers.get('retry-after'))
  assert.ok(wait > 0 && wait <= 600, String(wait))
  const body = await right.json()
  assert.equal(body.ok, false)
  assert.equal(body.enabled, true)
  assert.match(body.error, /Too many wrong tokens/)

  assert.equal((await put(A.url, { roles: ['x'] }, as(ip))).status, 429)
  assert.equal((await fetch(A.url + '/api/messages', { headers: as(ip) })).status, 429)
  assert.equal((await del(A.url, 'anything', as(ip))).status, 429)
  // a made-up address at the start of the header does not get around it
  assert.equal((await check(A.url, { ...auth, 'X-Forwarded-For': '1.2.3.4, ' + ip })).status, 429)
  // the public site still works for this address
  assert.equal((await fetch(A.url + '/api/content', { headers: { 'X-Forwarded-For': ip } })).status, 200)
  // the right token from another address still works
  assert.equal((await check(A.url, as('10.0.4.2'))).status, 200)
})

test('the right token clears the earlier wrong ones', async () => {
  const ip = '10.0.4.3'
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 9; i++) assert.equal((await check(A.url, as(ip, 'typo'))).status, 401)
    assert.equal((await check(A.url, as(ip))).status, 200, 'round ' + round)
  }
})

test('the lock ends once the window has passed', async () => {
  const ip = '10.0.5.1'
  for (let i = 0; i < 10; i++) assert.equal((await check(D.url, as(ip, 'guess'))).status, 401)
  assert.equal((await check(D.url, as(ip))).status, 429)
  await new Promise((r) => setTimeout(r, 1700))
  assert.equal((await check(D.url, as(ip))).status, 200)
})

/* ---------- saved content is cleaned before it is stored ---------- */
test('unknown fields are dropped before saving, so a deep or big extra value cannot blow up the file', async () => {
  // The deep value is written as text. JSON.stringify on a value this deep runs out of stack on some machines.
  const DEPTH = 2000
  const deep = '['.repeat(DEPTH) + ']'.repeat(DEPTH)
  const body = { projects: [{ ...goodProject, junk: 'DEEP' }], profile: { name: 'Me', constructor: 5, extra: 'x' } }
  const r = await put(A.url, JSON.stringify(body).replace('"DEEP"', deep))
  assert.equal(r.status, 200)
  const saved = await r.json()
  assert.deepEqual(saved.projects, [goodProject])
  assert.deepEqual(saved.profile, { name: 'Me' })
  const disk = await readFile(path.join(tmp, 'data-a', 'content.json'), 'utf8')
  assert.ok(disk.length < 5000, `content.json is ${disk.length} bytes`)
  assert.ok(!disk.includes('junk'))
  assert.equal((await put(A.url, { projects: null, profile: null })).status, 200)
})

test('GET /api/content gives a clean copy even if the file on disk has extra fields', async () => {
  const file = path.join(tmp, 'data-a', 'content.json')
  const old = await readFile(file, 'utf8')
  await writeFile(file, JSON.stringify({ ...JSON.parse(old), projects: [{ ...goodProject, extra: 'x'.repeat(5000) }] }))
  try {
    assert.deepEqual((await (await fetch(A.url + '/api/content')).json()).projects, [goodProject])
  } finally {
    await writeFile(file, old)
  }
})

test('a PUT answers with the clean content and drops old bad sections from the file', async () => {
  // D started with bad projects and cover sections and an unknown "hacked" section on disk
  const r = await put(D.url, { bio: ['new bio'] })
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { roles: ['fine'], bio: ['new bio'] })
  assert.deepEqual(JSON.parse(await readFile(path.join(tmp, 'data-d', 'content.json'), 'utf8')), { roles: ['fine'], bio: ['new bio'] })
})

/* ---------- messages: types, cutting, content type and limits ---------- */
test('POST /api/messages needs text as a string, and from as a string if it is given', async () => {
  const ip = { 'X-Forwarded-For': '10.0.6.1' }
  for (const body of [{ text: 12345 }, { text: ['hello there'] }, { text: { a: 1 } }, { text: 'hello there', from: 5 }, { text: 'hello there', from: ['x'] }]) {
    const r = await post(A.url, body, ip)
    assert.equal(r.status, 400, JSON.stringify(body))
    assert.ok((await r.json()).error)
  }
  assert.equal((await post(A.url, { text: 'no from at all' }, ip)).status, 201)
  assert.equal((await post(A.url, { text: 'from is null', from: null }, ip)).status, 201)
})

test('long text is cut without leaving half an emoji, and broken characters are fixed', async () => {
  const ip = { 'X-Forwarded-For': '10.0.6.2' }
  assert.equal((await post(A.url, { text: 'a'.repeat(1999) + '😀 tail', from: 'b'.repeat(199) + '😀' }, ip)).status, 201)
  assert.equal((await post(A.url, { text: 'lone \uD800 surrogate' }, ip)).status, 201)
  const list = await messages(A.url)
  const long = list.find((m) => m.text.startsWith('aaaa'))
  assert.equal(long.text, 'a'.repeat(1999))
  assert.equal(long.from, 'b'.repeat(199))
  for (const m of list) assert.ok(m.text.isWellFormed() && m.from.isWellFormed(), m.text)
})

test('PUT and POST need Content-Type application/json, otherwise 415', async () => {
  const ip = '10.0.6.3'
  for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', 'application/jsonx', '']) {
    const r = await fetch(A.url + '/api/messages', { method: 'POST', headers: { 'Content-Type': type, 'X-Forwarded-For': ip }, body: '{"text":"from a form"}' })
    assert.equal(r.status, 415, type)
    assert.match((await r.json()).error, /application\/json/)
  }
  // a plain form post from another site, as a browser would send it
  assert.equal((await fetch(A.url + '/api/messages', { method: 'POST', headers: { 'X-Forwarded-For': '10.0.6.4' }, body: new URLSearchParams({ text: 'hi there' }) })).status, 415)
  assert.equal((await put(A.url, { bio: ['x'] }, { ...auth, 'Content-Type': 'text/plain' })).status, 415)
  // a charset and a different case are fine
  assert.equal((await post(A.url, { text: 'with a charset' }, { 'Content-Type': 'application/json; charset=utf-8', 'X-Forwarded-For': '10.0.6.4' })).status, 201)
  assert.equal((await post(A.url, { text: 'in capitals' }, { 'Content-Type': 'Application/JSON', 'X-Forwarded-For': '10.0.6.4' })).status, 201)
  assert.ok(!(await messages(A.url)).some((m) => m.text === 'from a form'))
})

test('junk messages use up only the sender\'s own tries, not the shared limit', async () => {
  // 12 addresses send 4 empty messages each: 48 tries, more than the shared 30 a minute
  for (let n = 0; n < 12; n++) {
    for (let i = 0; i < 4; i++) assert.equal((await post(A.url, { text: ' ' }, { 'X-Forwarded-For': `10.0.7.${n}` })).status, 400)
  }
  // a real message from someone new still gets through
  assert.equal((await post(A.url, { text: 'a real one' }, { 'X-Forwarded-For': '10.0.7.99' })).status, 201)
})

test('one address gets 10 tries a minute, and Retry-After says the real seconds left', async () => {
  const ip = { 'X-Forwarded-For': '10.0.8.1' }
  for (let i = 0; i < 10; i++) assert.equal((await post(A.url, { text: '' }, ip)).status, 400)
  const r = await post(A.url, { text: 'a good one, but too late' }, ip)
  assert.equal(r.status, 429)
  const wait = Number(r.headers.get('retry-after'))
  assert.ok(wait >= 1 && wait <= 60, String(wait))
  assert.match((await r.json()).error, new RegExp(`${wait} seconds`))
})

/* ---------- broken files and a disk that cannot be written ---------- */
const listData = async () => readdir(path.join(tmp, 'data-e'))

test('a broken messages.json or content.json is copied aside before it is written over', async () => {
  assert.deepEqual(await (await fetch(E.url + '/api/content')).json(), {})
  assert.deepEqual(await (await fetch(E.url + '/api/messages', { headers: auth })).json(), [])

  assert.equal((await post(E.url, { text: 'first after the crash', from: 'x' })).status, 201)
  let files = await listData()
  const badMessages = files.filter((f) => f.startsWith('messages.json.bad-'))
  assert.equal(badMessages.length, 1)
  assert.equal(await readFile(path.join(tmp, 'data-e', badMessages[0]), 'utf8'), '[{"text": "half a file')
  assert.equal(JSON.parse(await readFile(path.join(tmp, 'data-e', 'messages.json'), 'utf8')).length, 1)

  assert.equal((await put(E.url, { roles: ['a'] })).status, 200)
  files = await listData()
  const badContent = files.filter((f) => f.startsWith('content.json.bad-'))
  assert.equal(badContent.length, 1)
  assert.equal(await readFile(path.join(tmp, 'data-e', badContent[0]), 'utf8'), '["not", "an", "object"]')

  // the files are fine now, so the next writes make no more copies
  assert.equal((await put(E.url, { roles: ['b'] })).status, 200)
  assert.equal((await post(E.url, { text: 'second one' })).status, 201)
  assert.equal((await listData()).filter((f) => f.includes('.bad-')).length, 2)
})

test('when the disk cannot be written, the message is still emailed and the answer says so', { skip: process.getuid?.() === 0 && 'root can write to read-only files' }, async () => {
  const dir = path.join(tmp, 'data-e')
  const id = (await (await fetch(E.url + '/api/messages', { headers: auth })).json())[0].id
  const sent = emails.length
  await chmod(path.join(dir, 'messages.json'), 0o444)
  await chmod(path.join(dir, 'content.json'), 0o444)
  await chmod(dir, 0o555)
  try {
    const r = await post(E.url, { text: 'saved nowhere', from: 'ro@example.com' })
    assert.equal(r.status, 503)
    assert.deepEqual(await r.json(), { error: 'Could not save the message' })
    // the email goes out on its own, so I wait a moment for it
    for (let i = 0; i < 40 && emails.length === sent; i++) await new Promise((ok) => setTimeout(ok, 50))
    assert.equal(emails.length, sent + 1)
    assert.match(emails.at(-1).text, /saved nowhere/)

    const p = await put(E.url, { roles: ['c'] })
    assert.equal(p.status, 503)
    assert.match((await p.json()).error, /^Could not save/)
    const d = await del(E.url, id)
    assert.equal(d.status, 503)
    assert.match((await d.json()).error, /^Could not delete/)
  } finally {
    await chmod(dir, 0o755)
    await chmod(path.join(dir, 'messages.json'), 0o644)
    await chmod(path.join(dir, 'content.json'), 0o644)
  }
  assert.equal((await post(E.url, { text: 'disk is back' })).status, 201)
})

test('a saved message is emailed', async () => {
  for (let i = 0; i < 40 && !emails.some((e) => /disk is back/.test(e.text)); i++) await new Promise((ok) => setTimeout(ok, 50))
  const mail = emails.find((e) => /disk is back/.test(e.text))
  assert.ok(mail)
  assert.deepEqual(mail.to, ['me@example.com'])
})

/* ---------- small ones ---------- */
test('the admin token must come as "Bearer <token>"', async () => {
  const ip = '10.0.9.1'
  assert.equal((await check(A.url, { Authorization: TOKEN, 'X-Forwarded-For': ip })).status, 401)
  assert.equal((await check(A.url, { Authorization: `Basic ${TOKEN}`, 'X-Forwarded-For': ip })).status, 401)
  assert.equal((await check(A.url, { Authorization: `bearer ${TOKEN}`, 'X-Forwarded-For': ip })).status, 200)
})

test('the Range unit is matched in any case', async () => {
  const part = await raw(A.url, '/music/song.m4a', { headers: { Range: 'BYTES=0-9' } })
  assert.equal(part.status, 206)
  assert.ok(part.body.equals(SONG.subarray(0, 10)))
})

test('every answer has a Content-Security-Policy that keeps the Hugging Face iframe allowed', async () => {
  const want = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'",
    "media-src 'self'", "connect-src 'self' https://api.github.com", "base-uri 'self'", "form-action 'self'", "object-src 'none'"]
  for (const p of ['/', '/admin', '/api/content']) {
    const csp = (await fetch(A.url + p)).headers.get('content-security-policy')
    const parts = csp.split(';').map((x) => x.trim())
    for (const w of want) assert.ok(parts.includes(w), `${p}: ${w}`)
    assert.ok(parts.some((x) => x.startsWith("frame-ancestors 'self' https://huggingface.co")), p)
    assert.ok(!csp.includes("'unsafe-eval'"))
  }
})

test('photos, the resume and robots.txt are kept an hour, music a day, the page not at all', async () => {
  const cases = [['/resume.pdf', 'public, max-age=3600'], ['/robots.txt', 'public, max-age=3600'], ['/music/song.m4a', 'public, max-age=86400'],
    ['/', 'no-cache'], ['/index.html', 'no-cache'], ['/admin', 'no-cache'], ['/some/page', 'no-cache']]
  for (const [p, want] of cases) {
    const r = await raw(A.url, p)
    assert.equal(r.headers['cache-control'], want, p)
    assert.ok(r.headers.etag, p)
  }
})

/* ---------- server F: shutdown with a request still running ---------- */
test('SIGTERM with a request still running exits soon after that request is answered', async () => {
  const body = JSON.stringify({ text: 'sent during shutdown' })
  const sock = connect(F.port, '127.0.0.1')
  await new Promise((ok) => sock.on('connect', ok))
  let got = ''
  sock.on('data', (d) => { got += d })
  // a keep-alive request whose body is only half sent
  sock.write(`POST /api/messages HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\n\r\n` + body.slice(0, 5))
  await new Promise((ok) => setTimeout(ok, 150))
  const exited = new Promise((ok) => F.child.on('exit', ok))
  F.child.kill('SIGTERM')
  await new Promise((ok) => setTimeout(ok, 150))
  const started = Date.now()
  sock.write(body.slice(5))
  assert.equal(await exited, 0)
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`)
  assert.match(got, /^HTTP\/1\.1 201/)
  sock.destroy()
})

/* ---------- server B: no admin token, no trusted proxy ---------- */
test('without ADMIN_TOKEN the admin routes are switched off', async () => {
  const check = await fetch(B.url + '/api/admin/check', { headers: auth })
  assert.equal(check.status, 401)
  assert.deepEqual(await check.json(), { ok: false, enabled: false })
  assert.equal((await put(B.url, { bio: 'x' })).status, 401)
  assert.equal((await put(B.url, { bio: 'x' }, { Authorization: 'Bearer ' })).status, 401)
  assert.equal((await fetch(B.url + '/api/messages', { headers: auth })).status, 401)
})

test('without TRUST_PROXY a made-up x-forwarded-for does not get around the limit', async () => {
  const codes = []
  for (let i = 0; i < 6; i++) codes.push((await post(B.url, { text: 'spam ' + i }, { 'X-Forwarded-For': `9.9.9.${i}` })).status)
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429])
})

/* ---------- server C: slow requests and shutdown ---------- */
test('a request body that never finishes is cut off', async () => {
  const started = Date.now()
  const answer = await new Promise((resolve, reject) => {
    const sock = connect(C.port, '127.0.0.1', () => {
      sock.write('POST /api/messages HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 500\r\n\r\n{"text":')
    })
    let got = ''
    sock.on('data', (d) => { got += d })
    sock.on('close', () => resolve(got))
    sock.on('error', reject)
  })
  assert.match(answer, /^HTTP\/1\.1 408/)
  assert.ok(Date.now() - started < 10_000)
  assert.equal((await fetch(C.url + '/health')).status, 200)
})

test('SIGTERM stops the server cleanly', async () => {
  const code = await new Promise((resolve) => {
    C.child.on('exit', resolve)
    C.child.kill('SIGTERM')
  })
  assert.equal(code, 0)
  assert.match(C.log(), /SIGTERM received/)
})
