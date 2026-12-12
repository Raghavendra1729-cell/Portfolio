// A small JSON file store. content.json and messages.json live in DATA_DIR.

import { readFile, writeFile, copyFile, mkdir, rename, unlink, access, constants } from 'node:fs/promises'
import path from 'node:path'
import { config } from './config.mjs'

const fileOf = (name) => path.join(config.dataDir, name)

// Files that could not be read as JSON of the right shape. The next write would replace them,
// so update() copies such a file aside first. Then nothing is lost if I fix it by hand.
const broken = new Set()

// Reads one file. A file that is missing gives the fallback ({} or []).
export async function load(name, fallback) {
  let text
  try {
    text = await readFile(fileOf(name), 'utf8')
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Could not read ${name}:`, err.message)
    return fallback
  }
  let value
  try { value = JSON.parse(text) } catch {}
  // a file that is not JSON or has the wrong shape is treated like a missing one
  if (Array.isArray(fallback) === Array.isArray(value) && typeof value === 'object' && value !== null) {
    broken.delete(name)
    return value
  }
  if (!broken.has(name)) console.error(`${name} is not valid JSON of the right shape, so I am ignoring it.`)
  broken.add(name)
  return fallback
}

// Copies a broken file to name.bad-<time> before it gets written over.
async function keepBroken(name) {
  if (!broken.has(name)) return
  const file = fileOf(name)
  const copy = `${file}.bad-${new Date().toISOString().replace(/[:.]/g, '-')}`
  // if the copy fails, this throws and the write does not happen, so the old file stays
  await copyFile(file, copy).catch((err) => { if (err.code !== 'ENOENT') throw err })
  broken.delete(name)
  console.error(`${name} was broken. I kept a copy in ${copy} before writing a new one.`)
}

async function write(name, value) {
  await mkdir(config.dataDir, { recursive: true })
  const file = fileOf(name)
  const text = JSON.stringify(value, null, 2)
  // I write to a second file and rename it, so a crash in the middle cannot leave half a file.
  const tmp = file + '.tmp'
  try {
    await writeFile(tmp, text)
    await rename(tmp, file)
  } catch {
    // some mounted disks do not allow rename, so write the file directly instead
    await writeFile(file, text)
    await unlink(tmp).catch(() => {})
  }
}

// Every change is "read the file, change it, write it back". These run one after another,
// so two requests at the same moment cannot lose each other's change. One failed write
// does not block the ones after it.
// If change() throws, nothing is written and the caller gets that error.
let queue = Promise.resolve()
export function update(name, fallback, change) {
  const job = queue.then(async () => {
    const next = change(await load(name, fallback))
    await keepBroken(name)
    await write(name, next)
    return next
  })
  queue = job.catch(() => {})
  return job
}

// Done once every write that was asked for so far has finished. Used when shutting down.
export const writesFinished = () => queue

// Makes DATA_DIR if it is missing and throws if I cannot write to it. Used once at startup.
export async function checkDataDir() {
  await mkdir(config.dataDir, { recursive: true })
  await access(config.dataDir, constants.W_OK)
}
