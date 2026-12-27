// The shapes of the content. The server checks saved sections against the same shapes
// (CHECKS in the backend), so a new field here must be added there too.

export type Skill = { key: string; name: string; note: string }
export type SkillRow = { group: string; keys: Skill[] }

export type ProjectLink = { label: string; href: string }
export type VizKind = 'server' | 'voice' | 'agent' | 'tokens' | 'pipeline' | 'search' | 'gateway'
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

// one coding site. solved and top (the top percentage) are 0 when the site does not give them.
export type CpSite = {
  site: string
  href: string // the profile link, or '' for a row that is not clickable
  title: string
  rating: number
  max: number
  solved: number
  top: number
  history: number[] // the rating after each contest, oldest first
}

export type PullRequest = { title: string; repo: string; date: string; url: string }
export type GitHubData = { repos: number; prs: PullRequest[] }

export type Season = 'winter' | 'spring' | 'monsoon' | 'autumn'
// every look is a season
export type Look = Season
// 'random' ("Surprise me") draws a look on every visit, 'none' is "Nothing falling" (a look without its particles)
export type LookChoice = Look | 'random' | 'none'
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
