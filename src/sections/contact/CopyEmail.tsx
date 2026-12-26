import { useEffect, useState } from 'react'

const SHOWN_MS = 2000

// the older way, for when the browser refuses the clipboard
function copyByHand(text: string) {
  const box = document.createElement('textarea')
  box.value = text
  box.style.position = 'fixed'
  box.style.opacity = '0'
  document.body.append(box)
  box.select()
  const done = document.execCommand('copy')
  box.remove()
  return done
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return copyByHand(text)
  }
}

export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'refused'>('idle')

  // "Copied" goes away after a moment. A refusal stays, so the address can be read and typed.
  useEffect(() => {
    if (state !== 'copied') return
    const timer = window.setTimeout(() => setState('idle'), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [state])

  return (
    <>
      <button className="btn" type="button" onClick={async () => setState((await copy(email)) ? 'copied' : 'refused')}>
        {state === 'copied' ? 'Copied' : 'Copy email address'}
      </button>
      <span className="copy-note" aria-live="polite">
        {state === 'copied' && <span className="sr-only">Email address copied</span>}
        {state === 'refused' && `Your browser did not allow copying. The address is ${email}`}
      </span>
    </>
  )
}
