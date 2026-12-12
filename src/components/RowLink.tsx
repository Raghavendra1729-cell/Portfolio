import type { ReactNode } from 'react'
import { ExternalLink } from './ExternalLink'

type RowLinkProps = { href: string; title: ReactNode; note: string; end: string }

// One row of a list of links: a bold title, a note in the middle and a short word or date at the end.
// The pull requests and the "More on GitHub" list are made of these (.pr in styles/opensource.css).
export function RowLink({ href, title, note, end }: RowLinkProps) {
  return (
    <ExternalLink className="pr" href={href}>
      <b>{title}</b>
      <span>{note}</span>
      <time>{end}</time>
    </ExternalLink>
  )
}
