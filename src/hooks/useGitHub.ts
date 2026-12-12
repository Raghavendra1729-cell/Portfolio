import { useEffect, useState } from 'react'
import { githubFallback } from '../data'
import { loadGitHub } from '../lib/github'

// My repo count and merged pull requests. It starts with the built-in numbers and swaps in the
// live ones when they arrive.
export function useGitHub() {
  const [github, setGitHub] = useState(githubFallback)
  useEffect(() => {
    loadGitHub().then(setGitHub)
  }, [])
  return github
}
