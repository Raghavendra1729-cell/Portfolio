// Which request goes where.
//
//   GET  /api/content        the saved content (anything not saved falls back to src/data.ts in the frontend)
//   PUT  /api/content        save one or more content sections        (admin)
//   GET  /api/admin/check    tells the admin page if its token is right
//   GET  /api/repo/:name     a repo's details and latest commits, cached from GitHub.
//                            Only for my repos (REPOS in config.mjs, plus the saved projects).
//   GET  /api/github         public repo count and merged pull requests, cached from GitHub
//   GET  /api/ratings        my ratings on the four coding sites, cached for an hour
//   POST /api/messages       a visitor leaves a message
//   GET  /api/messages       read the messages                        (admin)
//   DELETE /api/messages/:id delete one message                       (admin)
//   GET  /health             for uptime checks
//   A known path with the wrong method gets 405. PUT and POST need Content-Type: application/json.
//   everything else          the built site from dist/ (robots.txt comes from public/)
//
// Admin routes allow 10 wrong tokens from one address in 10 minutes. After that the address
// gets 429 for 10 minutes, even with the right token. See auth.mjs.

import { HttpError, send, setSecurityHeaders } from './http.mjs'
import { serveFile } from './static.mjs'
import {
  adminOnly, checkAdmin, health, getContent, saveContent, getRepo, getGithubSummary, getRatings,
  postMessage, getMessages, removeMessage,
} from './handlers.mjs'

// GET also answers HEAD. A path that ends in ":name" takes anything after the last slash
// of the pattern, and the handler gets that part.
const ROUTES = [
  ['GET', '/health', health],
  ['GET', '/health/', health],
  ['GET', '/api/content', getContent],
  ['PUT', '/api/content', adminOnly(saveContent)],
  ['GET', '/api/admin/check', checkAdmin],
  ['GET', '/api/repo/:name', getRepo],
  ['GET', '/api/github', getGithubSummary],
  ['GET', '/api/ratings', getRatings],
  ['GET', '/api/messages', adminOnly(getMessages)],
  ['POST', '/api/messages', postMessage],
  ['DELETE', '/api/messages/:id', adminOnly(removeMessage)],
]

// Gives back '' when a fixed pattern is this path, the last part for a ":name" pattern, or
// null when the pattern is for another path.
function matchPath(pattern, pathname) {
  const colon = pattern.indexOf(':')
  if (colon === -1) return pathname === pattern ? '' : null
  const start = pattern.slice(0, colon)
  return pathname.startsWith(start) ? pathname.slice(start.length) : null
}

// Looks a request up in a route table. Gives back
//   { handler, param }  when a route has this method and path
//   { allow }           when the path is known but not with this method (for the 405 answer)
//   null                when no route has this path
export function findRoute(routes, method, pathname) {
  const otherMethods = []
  for (const [routeMethod, pattern, handler] of routes) {
    const param = matchPath(pattern, pathname)
    if (param === null) continue
    if (routeMethod === method) return { handler, param }
    otherMethods.push(routeMethod === 'GET' ? 'GET, HEAD' : routeMethod)
  }
  return otherMethods.length ? { allow: otherMethods.join(', ') } : null
}

const isAdminPage = (pathname) => pathname === '/admin' || pathname.startsWith('/admin/')

async function route(req, res) {
  setSecurityHeaders(res)
  let url
  try {
    url = new URL('http://x' + (req.url.startsWith('/') ? req.url : '/' + req.url))
  } catch {
    return send(res, 400, 'Bad request')
  }
  const pathname = url.pathname
  // HEAD is GET without the body. send() leaves the body out.
  const method = req.method === 'HEAD' ? 'GET' : req.method

  const found = findRoute(ROUTES, method, pathname)
  if (found?.handler) return found.handler(req, res, found.param)
  if (found) return send(res, 405, { error: 'Method not allowed' }, { Allow: found.allow })
  if (pathname.startsWith('/api/')) return send(res, 404, { error: 'No such route' })

  // everything else is the built site, and that can only be read
  if (method !== 'GET') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' })
  // the admin page is only for me, so search engines should not list it
  if (isAdminPage(pathname)) res.setHeader('X-Robots-Tag', 'noindex')
  return serveFile(req, res, pathname)
}

// A handler that throws ends up here. An HttpError goes to the visitor with its own code,
// anything else is my bug and becomes a 500.
function answerError(req, res, err) {
  const code = err instanceof HttpError ? err.code : 500
  if (code === 500) console.error(err)
  if (res.headersSent || res.destroyed) return res.destroy()
  if (code === 500) return send(res, 500, { error: 'Something went wrong' })
  // After a body that was too big or broken, the rest of it may still be on its way.
  // I answer, close this connection and throw the rest away.
  send(res, code, { error: err.message }, { Connection: 'close' })
  req.resume()
}

// Answers one request. It never throws and the promise it gives back never fails.
export function handle(req, res) {
  return route(req, res).catch((err) => answerError(req, res, err))
}
