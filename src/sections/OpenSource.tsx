import { SectionHead } from '../components/SectionHead'
import { RowLink } from '../components/RowLink'
import { githubUser, smallFixes } from '../data'
import { useGitHub } from '../hooks/useGitHub'
import { monthYear } from '../lib/dates'

// GitHub's own search page for my merged pull requests in other people's repos
const MERGED_ELSEWHERE = `author%3A${githubUser}+is%3Apr+is%3Amerged+-user%3A${githubUser}`
const ALL_MERGED = `https://github.com/search?q=${MERGED_ELSEWHERE}&type=pullrequests`

export function OpenSource() {
  const { prs } = useGitHub()
  // the small Hacktoberfest ones are counted but folded into one row
  const shown = prs.filter((pr) => !smallFixes.test(pr.repo + ' ' + pr.title))
  const small = prs.length - shown.length
  return (
    <section className="opensource" id="opensource">
      <SectionHead title="Open source">
        {prs.length} pull requests merged into other people's projects so far. The count comes straight from GitHub, so
        it grows by itself.
      </SectionHead>
      <div className="prs">
        {shown.map((pr) => (
          <RowLink key={pr.url + pr.title} href={pr.url} title={pr.title} note={pr.repo} end={monthYear(pr.date)} />
        ))}
        {small > 0 && (
          <RowLink href={ALL_MERGED} title={<>{small} small first contributions</>} note="Hacktoberfest" end="2024" />
        )}
      </div>
    </section>
  )
}
