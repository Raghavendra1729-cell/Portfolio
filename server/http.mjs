// Small helpers for answering a request: send an answer, read a JSON body, the headers that
// go on every answer, and the visitor's address.

import zlib from 'node:zlib'
import { config } from './config.mjs'
import { isObject } from './util.mjs'

// An error that should reach the visitor with its own status code, like 400 or 413.
export class HttpError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

// Which compression the browser accepts. Brotli is smaller, so it goes first.
export function pickEncoding(req) {
  const accepted = new Set()
  for (const part of String(req.headers['accept-encoding'] || '').split(',')) {
    const [name, ...params] = part.trim().toLowerCase().split(';')
    const q = params.map((param) => param.trim()).find((param) => param.startsWith('q='))
    if (name && !(q && Number(q.slice(2)) === 0)) accepted.add(name.trim())
  }
  return accepted.has('br') ? 'br' : accepted.has('gzip') ? 'gzip' : ''
}

function compress(data, encoding) {
  if (encoding === 'br') return zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
  return zlib.gzipSync(data)
}

// Sends text as it is and anything else as JSON. Nothing is cached unless the headers say so.
export function send(res, code, body, headers = {}) {
  const isText = typeof body === 'string'
  let data = Buffer.from(isText ? body : JSON.stringify(body))
  const all = {
    'Content-Type': isText ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  }
  // bigger JSON answers (the saved content, the messages) are worth compressing
  if (data.length > 1024) {
    const encoding = pickEncoding(res.req)
    if (encoding) {
      data = compress(data, encoding)
      all['Content-Encoding'] = encoding
    }
    all.Vary = 'Accept-Encoding'
  }
  all['Content-Length'] = data.length
  res.writeHead(code, all)
  // HEAD is GET without the body
  res.end(res.req.method === 'HEAD' ? undefined : data)
}

// PUT and POST must say they send JSON. A plain HTML form on another site cannot send that
// type, so this also stops cross-site form posts. A charset after it is fine.
export function requireJson(req) {
  if (/^application\/json\s*(;|$)/i.test(String(req.headers['content-type'] || ''))) return
  throw new HttpError(415, 'Send JSON with Content-Type: application/json')
}

function parseJsonObject(text) {
  let value
  try { value = JSON.parse(text || '{}') } catch { throw new HttpError(400, 'bad json') }
  // every route expects an object like {"text": "..."}; null, a number or a list is a mistake
  if (!isObject(value)) throw new HttpError(400, 'bad json')
  return value
}

// Reads the body as a JSON object. A body over the limit is a 413.
export function readJsonBody(req, limit = 200_000) {
  return new Promise((resolve, reject) => {
    // if the browser says up front that the body is too big, I do not read it at all
    if (Number(req.headers['content-length']) > limit) return reject(new HttpError(413, 'too large'))
    let size = 0
    const parts = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        parts.length = 0
        reject(new HttpError(413, 'too large'))
      } else parts.push(chunk)
    })
    req.on('end', () => {
      try { resolve(parseJsonObject(Buffer.concat(parts).toString('utf8'))) } catch (err) { reject(err) }
    })
    req.on('error', reject)
    req.on('close', () => reject(new HttpError(400, 'the request stopped early')))
  })
}

// The page may only load things from this site, plus the GitHub API that the frontend calls
// when the backend is missing. style-src needs 'unsafe-inline' because React and GSAP set
// style attributes. frame-ancestors keeps the page allowed inside the Hugging Face iframe.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
  "font-src 'self'", "media-src 'self'", "connect-src 'self' https://api.github.com", "base-uri 'self'",
  "form-action 'self'", "object-src 'none'", `frame-ancestors ${config.frameAncestors}`,
].join('; ')

// These go on every answer.
// I do not send X-Frame-Options, because it can only say "nobody" or "only me", and a
// Hugging Face Space is shown inside an iframe on huggingface.co. frame-ancestors can name sites.
export function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY)
  // the site never needs these, so a bad script or an embedded page cannot ask for them either
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  // COOP only counts for a top-level page. Browsers ignore it inside an iframe, so the
  // Hugging Face Space page can still show the site. It only cuts the link to other windows.
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
}

// The visitor's address, used for the message limit and the wrong-token limit.
// Anyone can type any x-forwarded-for header, so by default I ignore it and use the real
// connection. Behind a proxy (like on Hugging Face) every visitor would then look like the
// proxy, so TRUST_PROXY=1 says "one proxy is in front". A proxy adds the address it saw to
// the END of the header, so I count from the end. The start of the header is never trusted.
export function clientIp(req, trustedProxies = config.trustProxy) {
  const direct = req.socket.remoteAddress || ''
  if (!trustedProxies) return direct
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean)
  return forwarded.at(-trustedProxies) || direct
}
