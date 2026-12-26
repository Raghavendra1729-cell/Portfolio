// My ratings on the four coding sites. Each site is asked on its own and cached for an hour,
// so one that is down never breaks the others.

import { config } from './config.mjs'
import { cached } from './cache.mjs'

const TIMEOUT_MS = 8000
const AGENT = 'portfolio-server'
// CodeChef only answers reliably when the name looks like a browser
const BROWSER_AGENT = `Mozilla/5.0 (compatible; ${AGENT})`

async function ask(url, options = {}) {
  const answer = await fetch(url, {
    ...options,
    headers: { 'User-Agent': AGENT, ...options.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!answer.ok) throw new Error(`${new URL(url).host} ${answer.status}`)
  return answer
}
const askJson = async (url, options) => (await ask(url, options)).json()

// Anything that is not a sensible rating is an error, so a wrong number never reaches the page
function rating(value) {
  const n = Math.round(Number(value))
  if (!(n >= 1 && n <= 4000)) throw new Error('not a rating: ' + value)
  return n
}
const ratingList = (values) => {
  if (!values.length) throw new Error('no contests')
  return values.map(rating)
}

// every answer has the same fields. max is never below the rating or the history.
const standing = (site, now, history, extra) => ({
  site,
  rating: now,
  history,
  ...extra,
  max: Math.max(now, ...history, extra.max ?? 0),
})

const capital = (word = '') => word.slice(0, 1).toUpperCase() + word.slice(1)

async function codeforces() {
  const api = `${config.codeforcesApi}/api`
  const handle = config.codeforcesHandle
  // one after the other, because Codeforces limits how fast it may be asked
  const info = await askJson(`${api}/user.info?handles=${handle}`)
  const contests = await askJson(`${api}/user.rating?handle=${handle}`)
  const user = info.result[0]
  return standing('Codeforces', rating(user.rating), ratingList(contests.result.map((c) => c.newRating)), {
    max: rating(user.maxRating),
    title: capital(user.rank),
  })
}

const LEETCODE_QUERY = `query ($name: String!) {
  matchedUser(username: $name) { submitStatsGlobal { acSubmissionNum { difficulty count } } }
  userContestRanking(username: $name) { rating topPercentage badge { name } }
  userContestRankingHistory(username: $name) { attended rating }
}`

async function leetcode() {
  const { data } = await askJson(`${config.leetcodeApi}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: LEETCODE_QUERY, variables: { name: config.leetcodeUser } }),
  })
  const attended = data.userContestRankingHistory.filter((contest) => contest.attended)
  const solved = data.matchedUser.submitStatsGlobal.acSubmissionNum.find((row) => row.difficulty === 'All')?.count
  const top = Number(data.userContestRanking.topPercentage)
  return standing('LeetCode', rating(data.userContestRanking.rating), ratingList(attended.map((c) => c.rating)), {
    title: data.userContestRanking.badge?.name || '',
    ...(solved > 0 ? { solved } : {}),
    ...(top > 0 && top <= 100 ? { top } : {}),
  })
}

// AtCoder's colour names, by the lowest rating of each
const ATCODER_COLOURS = [
  [2800, 'Red'], [2400, 'Orange'], [2000, 'Yellow'], [1600, 'Blue'],
  [1200, 'Cyan'], [800, 'Green'], [400, 'Brown'], [0, 'Gray'],
]

async function atcoder() {
  const contests = await askJson(`${config.atcoderApi}/users/${config.atcoderUser}/history/json`)
  const history = ratingList(contests.filter((c) => c.IsRated).map((c) => c.NewRating))
  const now = history.at(-1)
  return standing('AtCoder', now, history, { title: ATCODER_COLOURS.find(([from]) => now >= from)[1] })
}

// the rating where each CodeChef star after the first begins
const STAR_FROM = [1400, 1600, 1800, 2000, 2200, 2500]

// CodeChef has no API, so I read the profile page. The history sits in it as a script.
export function readCodechef(page) {
  const list = JSON.parse(/all_rating\s*=\s*(\[.*?\]);/s.exec(page)?.[1] ?? '[]')
  const history = ratingList(list.map((contest) => contest.rating))
  const now = history.at(-1)
  const highest = /Highest Rating\s*(\d+)/.exec(page)?.[1]
  return standing('CodeChef', now, history, {
    ...(highest ? { max: rating(highest) } : {}),
    title: `${1 + STAR_FROM.filter((from) => now >= from).length} star`,
  })
}

async function codechef() {
  const url = `${config.codechefUrl}/users/${config.codechefUser}`
  return readCodechef(await (await ask(url, { headers: { 'User-Agent': BROWSER_AGENT } })).text())
}

const SITES = { LeetCode: leetcode, CodeChef: codechef, Codeforces: codeforces, AtCoder: atcoder }

// The sites that have an answer, old or new. One that never answered is left out.
export async function allRatings() {
  const asked = Object.entries(SITES).map(([site, load]) => cached('rating:' + site, 60, load))
  const answers = await Promise.allSettled(asked)
  return answers.filter((answer) => answer.status === 'fulfilled').map((answer) => answer.value)
}
