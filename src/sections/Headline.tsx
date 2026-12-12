import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { useGitHub } from '../hooks/useGitHub'
import { calm, countUp } from '../lib/motion'
import { go } from '../lib/scroll'

// n is the number, tail what is written right after it, to the section the tile scrolls to
type Tile = { n: number; tail: string; label: string; to: string }

/* The four big numbers under the cover. The repo count is live from GitHub. */
export function Headline() {
  const ref = useRef<HTMLElement>(null)
  const { repos } = useGitHub()
  const tiles: Tile[] = [
    { n: 1000, tail: '+', label: 'problems solved in competitive programming', to: 'cp' },
    { n: 2, tail: '', label: 'terms as a teaching assistant for DSA', to: 'experience' },
    { n: repos, tail: '', label: 'public repositories on GitHub', to: 'work' },
    { n: 365, tail: '', label: 'days in a row solving problems on LeetCode', to: 'cp' },
  ]
  // runs again when the live repo count arrives, so that tile counts up to the new number
  useGSAP(
    () => {
      if (calm) return
      gsap.utils.toArray<HTMLElement>('.head-n').forEach((el, i) => {
        countUp(el, {
          to: Number(el.dataset.to),
          duration: 1.4,
          delay: i * 0.1,
          trigger: ref.current,
          start: 'top 85%',
        })
      })
    },
    { scope: ref, dependencies: [repos] },
  )
  return (
    <section className="headline" ref={ref} aria-label="At a glance">
      {tiles.map((tile) => (
        <button key={tile.label} onClick={() => go(tile.to)}>
          <b>
            <span className="head-n" data-to={tile.n}>
              {tile.n}
            </span>
            {tile.tail}
          </b>
          <span>{tile.label}</span>
        </button>
      ))}
    </section>
  )
}
