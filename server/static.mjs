// Serves the built site from dist/: the right file for a path, cache rules, compression
// for text files and parts of a file (Range) for music.

import { readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream'
import { promisify } from 'node:util'
import zlib from 'node:zlib'
import path from 'node:path'
import { config } from './config.mjs'
import { send, pickEncoding } from './http.mjs'

const TEXT = '; charset=utf-8'
const TYPES = {
  '.html': 'text/html' + TEXT,
  '.js': 'text/javascript' + TEXT,
  '.mjs': 'text/javascript' + TEXT,
  '.css': 'text/css' + TEXT,
  '.json': 'application/json' + TEXT,
  '.map': 'application/json' + TEXT,
  '.txt': 'text/plain' + TEXT,
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}
// Text files shrink a lot. Photos, fonts, music and PDFs are already packed, so they are left alone.
const SHRINKS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.map', '.svg', '.xml', '.txt'])
// Very small files are not worth it, and very big ones would sit in memory.
const SHRINK_FROM = 1024
const SHRINK_UNDER = 5_000_000
const MAX_PACKED = 200

/* ---------- which file ---------- */

// Turns the path of a request into a file inside distDir. Gives back { file, clean }, where
// clean is the tidy path, or { refuse: [code, text] } when the path must not be served.
// It only looks at the path. It does not check that the file exists.
export function locate(urlPath, distDir) {
  let decoded
  try { decoded = decodeURIComponent(urlPath) } catch { return { refuse: [400, 'Bad request'] } }
  if (decoded.includes('\0')) return { refuse: [400, 'Bad request'] }
  // normalize() folds every ".." away while the path still starts with "/", so the result
  // cannot climb above dist/. The check after it is a second lock on the same door.
  const clean = path.normalize('/' + decoded)
  const file = path.join(distDir, clean)
  if (file !== distDir && !file.startsWith(distDir + path.sep)) return { refuse: [403, 'Forbidden'] }
  // files and folders that start with a dot (.env, .git) are never served
  if (clean.split(/[/\\]/).some((part) => part.startsWith('.'))) return { refuse: [404, 'Not found'] }
  return { file, clean }
}

const fileInfo = (file) => stat(file).then((info) => (info.isFile() ? info : null), () => null)

// The file to send and its size and change time, as { file, info }, or { refuse } like locate().
async function findFile(urlPath) {
  const located = locate(urlPath, config.distDir)
  if (located.refuse) return located
  const info = await fileInfo(located.file)
  if (info) return { file: located.file, info }
  // a path with a file extension that does not exist is a real 404. Anything else is a page of the app.
  if (path.extname(located.clean)) return { refuse: [404, 'Not found'] }
  const page = path.join(config.distDir, 'index.html')
  const pageInfo = await stat(page).catch(() => null)
  if (!pageInfo) return { refuse: [503, 'The site is not built yet. Run: npm run build'] }
  return { file: page, info: pageInfo }
}

/* ---------- headers ---------- */

// index.html is always checked again so a new build shows up at once. Files in assets/ have
// a hash in their name, so they never change. Photos, the resume and the icon may change
// with a deploy, so they are kept for an hour, music for a day. The ETag still works after that.
export function cacheControl(file, distDir) {
  const inFolder = (name) => file.startsWith(path.join(distDir, name) + path.sep)
  if (inFolder('assets')) return 'public, max-age=31536000, immutable'
  if (path.extname(file).toLowerCase() === '.html') return 'no-cache'
  if (inFolder('music')) return 'public, max-age=86400'
  return 'public, max-age=3600'
}

// Changes when the file changes. The compressed copies get their own, because their bytes differ.
function etagOf(info, encoding) {
  const size = info.size.toString(16)
  const changed = Math.floor(info.mtimeMs).toString(16)
  return `W/"${size}-${changed}${encoding ? '-' + encoding : ''}"`
}

const browserHasIt = (req, etag) =>
  String(req.headers['if-none-match'] || '').split(',').some((tag) => tag.trim() === etag)

/* ---------- compressed text files ---------- */

const brotli = promisify(zlib.brotliCompress)
const gzip = promisify(zlib.gzip)
// Each text file is compressed once and kept in memory. The key has the size and the
// change time in it, so a new build is picked up without a restart.
const packed = new Map()
function pack(file, info, encoding) {
  const key = `${encoding}:${file}:${info.size}:${info.mtimeMs}`
  let job = packed.get(key)
  if (!job) {
    if (packed.size >= MAX_PACKED) packed.clear()
    const shrink = encoding === 'br'
      ? (raw) => brotli(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } })
      : (raw) => gzip(raw)
    job = readFile(file).then(shrink)
    packed.set(key, job)
    job.catch(() => packed.delete(key))
  }
  return job
}

async function sendPacked(req, res, file, info, encoding, headers) {
  const data = await pack(file, info, encoding)
  res.writeHead(200, { ...headers, 'Content-Encoding': encoding, 'Content-Length': data.length })
  res.end(req.method === 'HEAD' ? undefined : data)
}

/* ---------- whole files and parts of them ---------- */

// Reads "Range: bytes=0-99". Gives back {start, end}, or 'bad' if it cannot be satisfied,
// or null if there is no range I understand (then the whole file is sent).
export function parseRange(header, size) {
  const found = /^bytes=(\d*)-(\d*)$/i.exec(String(header || '').trim())
  if (!found || (found[1] === '' && found[2] === '')) return null
  const [, from, to] = found
  let start, end
  if (from === '') { // "bytes=-500" means the last 500 bytes
    const last = Number(to)
    if (last === 0) return 'bad'
    start = Math.max(0, size - last)
    end = size - 1
  } else {
    start = Number(from)
    end = to === '' ? size - 1 : Math.min(Number(to), size - 1)
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) return 'bad'
  return { start, end }
}

// The range the browser asked for. With If-Range it only counts while the file is unchanged.
function wantedRange(req, etag, size) {
  const ifRange = req.headers['if-range']
  if (!req.headers.range || (ifRange && ifRange !== etag)) return null
  return parseRange(req.headers.range, size)
}

function sendPlain(req, res, file, info, etag, headers) {
  // Safari will not play audio unless the server can send a part of the file.
  headers = { ...headers, 'Accept-Ranges': 'bytes' }
  const range = wantedRange(req, etag, info.size)
  if (range === 'bad') {
    res.writeHead(416, { ...headers, 'Content-Range': `bytes */${info.size}`, 'Content-Length': 0 })
    return res.end()
  }
  if (range) {
    const length = range.end - range.start + 1
    const contentRange = `bytes ${range.start}-${range.end}/${info.size}`
    res.writeHead(206, { ...headers, 'Content-Range': contentRange, 'Content-Length': length })
  } else {
    res.writeHead(200, { ...headers, 'Content-Length': info.size })
  }
  if (req.method === 'HEAD' || info.size === 0) return res.end()
  // pipeline closes the file if the visitor leaves in the middle, and a read error
  // ends this one response instead of crashing the whole server
  pipeline(createReadStream(file, range || {}), res, (err) => {
    if (err && err.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error('Could not send', file, err.message)
  })
}

/* ---------- answering a request ---------- */

export async function serveFile(req, res, urlPath) {
  const found = await findFile(urlPath)
  if (found.refuse) return send(res, ...found.refuse)
  const { file, info } = found
  const extension = path.extname(file).toLowerCase()
  const shrinks = SHRINKS.has(extension)
  const worthShrinking = shrinks && info.size > SHRINK_FROM && info.size < SHRINK_UNDER
  const encoding = worthShrinking ? pickEncoding(req) : ''
  const etag = etagOf(info, encoding)
  const headers = {
    'Content-Type': TYPES[extension] || 'application/octet-stream',
    'Cache-Control': cacheControl(file, config.distDir),
    ETag: etag,
    'Last-Modified': info.mtime.toUTCString(),
  }
  if (shrinks) headers.Vary = 'Accept-Encoding'
  // the browser already has this exact file
  if (browserHasIt(req, etag)) {
    res.writeHead(304, headers)
    return res.end()
  }
  if (encoding) return sendPacked(req, res, file, info, encoding, headers)
  return sendPlain(req, res, file, info, etag, headers)
}
