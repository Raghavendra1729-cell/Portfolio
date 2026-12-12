// What the site reads from GitHub: the repo count, my merged pull requests and each project's
// latest commits. My backend caches all of it. If the backend is missing, GitHub is asked directly.
// Each answer is fetched once per page load and shared.
import { githubFallback, githubUser, type GitHubData } from '../data'

export type Commit = { message: string; date: string; url: string }
export type RepoInfo = { language?: string; pushed?: string; commits: Commit[] }

// only the fields I read from GitHub's own answers
type ApiUser = { public_repos: number }
type ApiPullRequest = { title: string; repository_url: string; closed_at: string; html_url: string }
type ApiSearch = { items: ApiPullRequest[] }
type ApiCommit = { html_url: string; commit: { message: string; author: { date: string } } }

const API = 'https://api.github.com'
const MERGED_ELSEWHERE = `author:${githubUser}+type:pr+is:merged+-user:${githubUser}`
const COMMITS_ASKED = 15
const COMMITS_SHOWN = 5
const ENOUGH_GOOD_COMMITS = 3
const SHORTEST_GOOD_MESSAGE = 18
const SAYS_NOTHING = /^(merge|minor|done|wip|update readme|deleted)\b/i
const LONGEST_MESSAGE = 90

// my backend, when it is running. Anything else (no backend, an error page) gives null.
async function fromBackend<T>(path: string): Promise<T | null> {
  const answer = await fetch(path).catch(() => null)
  if (!answer?.ok || !answer.headers.get('content-type')?.includes('json')) return null
  return (await answer.json()) as T
}

async function fetchGitHub(): Promise<GitHubData> {
  try {
    const mine = await fromBackend<GitHubData>('/api/github')
    if (mine) return mine
    const [user, search] = await Promise.all([
      fetch(`${API}/users/${githubUser}`),
      fetch(`${API}/search/issues?q=${MERGED_ELSEWHERE}&per_page=30`),
    ])
    if (!user.ok || !search.ok) return githubFallback
    const { public_repos } = (await user.json()) as ApiUser
    const { items } = (await search.json()) as ApiSearch
    return {
      repos: public_repos,
      prs: items.map((pr) => ({
        title: pr.title,
        repo: pr.repository_url.split('repos/')[1],
        date: pr.closed_at.slice(0, 10),
        url: pr.html_url,
      })),
    }
  } catch {
    return githubFallback
  }
}

async function fetchRepo(name: string): Promise<RepoInfo | null> {
  try {
    const mine = await fromBackend<RepoInfo>(`/api/repo/${name}`)
    if (mine) return mine
    // no backend: ask GitHub directly
    const answer = await fetch(`${API}/repos/${githubUser}/${name}/commits?per_page=${COMMITS_ASKED}`)
    if (!answer.ok) return null
    const list = (await answer.json()) as ApiCommit[]
    return {
      commits: list.map((c) => ({
        message: c.commit.message.split('\n')[0],
        date: c.commit.author.date,
        url: c.html_url,
      })),
    }
  } catch {
    return null
  }
}

/* live numbers from GitHub, fetched once and shared */
let githubOnce: Promise<GitHubData> | null = null
export function loadGitHub(): Promise<GitHubData> {
  githubOnce ??= fetchGitHub()
  return githubOnce
}

const repoOnce = new Map<string, Promise<RepoInfo | null>>()
export function loadRepo(name: string): Promise<RepoInfo | null> {
  let asked = repoOnce.get(name)
  if (!asked) {
    asked = fetchRepo(name)
    repoOnce.set(name, asked)
  }
  return asked
}

// Leave out commits that say nothing ("done", "minor changes") and merges, then keep the newest five.
// If that would leave fewer than three, show the plain newest five instead.
export function worthShowing(list: Commit[]): Commit[] {
  const good = list.filter((c) => c.message.length >= SHORTEST_GOOD_MESSAGE && !SAYS_NOTHING.test(c.message))
  return (good.length >= ENOUGH_GOOD_COMMITS ? good : list).slice(0, COMMITS_SHOWN)
}

// Long commit messages are cut to their first line, then their first sentence, with an ellipsis
// when something was left out. The full message stays in the link's title.
export function shortMessage(message: string): string {
  const line = message.split('\n')[0].trim()
  const firstSentence = line.match(/^(.+?[.!?])\s/)
  let short = firstSentence ? firstSentence[1] : line
  if (short.length > LONGEST_MESSAGE) short = short.slice(0, LONGEST_MESSAGE).replace(/\s+\S*$/, '')
  if (short.length < message.trim().length) short = short.replace(/[\s.,;:!?-]+$/, '') + '…'
  return short
}
