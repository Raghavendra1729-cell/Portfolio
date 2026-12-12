import { ExternalLink } from '../../components/ExternalLink'
import { githubUser } from '../../data'
import type { RepoState } from '../../hooks/useRepo'
import { day } from '../../lib/dates'
import { shortMessage, worthShowing } from '../../lib/github'

// with three commits or fewer each one gets more room, so the panel does not look empty
const FEW = 3

type CommitsProps = { repo: string; info: RepoState }

/* The right side of a card's back: what was last pushed to the repo */
export function Commits({ repo, info }: CommitsProps) {
  const loaded = info !== null && info !== 'loading' ? info : null
  const list = loaded ? worthShowing(loaded.commits) : []
  const few = list.length > 0 && list.length <= FEW
  return (
    <div className={`commits ${few ? 'few' : ''}`}>
      <div className="commits-head">
        <b>Latest commits</b>
        <ExternalLink href={`https://github.com/${githubUser}/${repo}/commits`}>Full history</ExternalLink>
      </div>
      {info === 'loading' && <p>Loading from GitHub</p>}
      {info === null && <p>GitHub did not answer. The full history is one click away.</p>}
      {loaded && (
        <>
          <ol>
            {list.map((commit) => (
              <li key={commit.url}>
                <ExternalLink href={commit.url} title={commit.message}>
                  <span>{shortMessage(commit.message)}</span>
                  <time>{day(commit.date)}</time>
                </ExternalLink>
              </li>
            ))}
          </ol>
          {loaded.language && loaded.pushed && (
            <p className="commits-foot">
              <b>{loaded.language}</b>
              <span>last pushed {day(loaded.pushed)}</span>
            </p>
          )}
        </>
      )}
    </div>
  )
}
