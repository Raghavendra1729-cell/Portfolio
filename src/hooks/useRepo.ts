import { useEffect, useEffectEvent, useState } from 'react'
import { loadRepo, type RepoInfo } from '../lib/github'

// 'loading' until GitHub answered, null when it did not
export type RepoState = RepoInfo | null | 'loading'

// A repo's latest commits. Nothing is asked for until `wanted` is true, so a card only loads
// its commits once it is near the screen. `beforeArrival` runs just before the answer is put on
// the page, which is the last moment to measure the page as it was.
export function useRepo(repo: string, wanted: boolean, beforeArrival: () => void): RepoState {
  const [info, setInfo] = useState<RepoState>('loading')
  const arriving = useEffectEvent(beforeArrival)
  useEffect(() => {
    if (!wanted) return
    loadRepo(repo).then((answer) => {
      arriving()
      setInfo(answer)
    })
  }, [wanted, repo])
  return info
}
