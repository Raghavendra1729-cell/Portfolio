// The shapes of the content. The server checks saved sections against the same shapes
// (CHECKS in the backend), so a new field here must be added there too.

export type Skill = { key: string; name: string; note: string }
export type SkillRow = { group: string; keys: Skill[] }

export type ProjectLink = { label: string; href: string }
export type VizKind = 'server' | 'voice' | 'agent' | 'tokens' | 'pipeline' | 'search'
export type Project = {
  id: string
  title: string
  line: string
  year: string
  tags: string[]
  detail: string
  stats: string[]
  links: ProjectLink[]
  repo: string // the GitHub repo name, used to show its latest commits
  viz: VizKind
}

export type PullRequest = { title: string; repo: string; date: string; url: string }
export type GitHubData = { repos: number; prs: PullRequest[] }

export type Season = 'winter' | 'spring' | 'monsoon' | 'autumn'
// a look is a season, or one of the two looks that are not seasons
export type Look = Season | 'midnight' | 'paper'
// 'auto' follows the calendar, 'none' is "Nothing falling" (the calendar's season without its particles)
export type LookChoice = Look | 'auto' | 'none'
// what falls over the cover: a season, or 'none' for "Nothing falling"
export type Falling = Season | 'none'
// fx is the one word the picker shows under the name
export type LookInfo = { id: Look; name: string; fx: string; theme: string; songs: string[]; pack: string }

export type Theme = {
  id: string
  name: string
  bg: string
  fg: string
  bg2: string
  fg2: string
  accent: string
  onAccent: string
  tint: string
  cards: [string, string][]
}
