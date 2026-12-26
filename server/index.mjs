// The backend for the portfolio. Plain Node, no framework and no packages to install.
// This file only starts the server and stops it cleanly. The rest is in the files next to it:
//
//   config.mjs    every setting, read from the environment (the list of settings is at its top)
//   router.mjs    which method and path goes to which handler (the list of routes is at its top)
//   handlers.mjs  what each API route does
//   http.mjs      sending answers, reading JSON bodies, the security headers, the visitor's address
//   auth.mjs      the admin token and the lock after too many wrong ones
//   content.mjs   the checks for saved content sections
//   messages.mjs  message rules, limits per minute, saving and the optional email
//   github.mjs    what I ask GitHub for and the hourly call budget
//   ratings.mjs   my ratings on the coding sites
//   cache.mjs     keeping answers from other sites for a while
//   store.mjs     the JSON files in DATA_DIR
//   static.mjs    serving the built site from dist/
//   util.mjs      one small check the others share

import { createServer } from 'node:http'
import { config } from './config.mjs'
import { handle } from './router.mjs'
import { checkDataDir, writesFinished } from './store.mjs'
import { forgetOldWrongTokens } from './auth.mjs'
import { forgetOldFailures } from './cache.mjs'
import { forgetQuietAddresses } from './messages.mjs'

let stopping = false

const server = createServer({ connectionsCheckingInterval: Math.min(5000, config.requestTimeoutMs) }, (req, res) => {
  // While shutting down, a keep-alive connection becomes idle once its last answer is sent.
  // I close it right then, so the server can exit without waiting for the 8 second timer.
  res.on('finish', () => { if (stopping) setImmediate(() => server.closeIdleConnections()) })
  if (stopping) res.setHeader('Connection', 'close')
  handle(req, res)
})

// A client that sends its request very slowly, or never finishes it, is cut off.
server.headersTimeout = Math.min(15_000, config.requestTimeoutMs) // time allowed for the headers
server.requestTimeout = config.requestTimeoutMs // time allowed for the whole request, body included
server.keepAliveTimeout = 65_000 // a little longer than most proxies wait, so they close first
server.timeout = 120_000 // a connection where nothing moves for two minutes is dropped

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${config.port} is already in use.` : err)
  process.exit(1)
})

server.listen(config.port, config.host, async () => {
  console.log(`Portfolio server on http://localhost:${server.address().port}`)
  if (!config.adminToken) console.log('ADMIN_TOKEN is not set, so the admin page cannot save anything.')
  else if (config.adminToken.length < 16) console.log('ADMIN_TOKEN is short. A long random one is safer.')
  try {
    await checkDataDir()
    console.log(`Saving content and messages in ${config.dataDir}`)
  } catch (err) {
    const why = `I cannot write to DATA_DIR (${config.dataDir}): ${err.message}.`
    console.error(`${why} The site works, but saving will fail.`)
  }
})

// Once a minute, forget addresses that have been quiet, old failures and old wrong
// tokens. Without this the server would keep one entry for every visitor forever.
// unref() means this timer alone does not keep the process running.
setInterval(() => {
  forgetQuietAddresses()
  forgetOldFailures()
  forgetOldWrongTokens()
}, 60_000).unref()

// Docker and Hugging Face send SIGTERM before they stop the container. I stop taking new
// connections, let the running requests and file writes finish, then exit.
function stop(signal) {
  if (stopping) return
  stopping = true
  console.log(`${signal} received, shutting down.`)
  server.close(() => writesFinished().then(() => process.exit(0)))
  server.closeIdleConnections()
  setTimeout(() => process.exit(0), 8000).unref() // do not wait forever for a stuck connection
}
process.on('SIGTERM', () => stop('SIGTERM'))
process.on('SIGINT', () => stop('SIGINT'))

// A promise that fails with nobody listening should be logged, not take the site down.
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err))
