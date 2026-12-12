import { useRef, useState } from 'react'
import { ExternalLink } from '../components/ExternalLink'
import { profile } from '../data'
import { useEscape } from '../hooks/useEscape'
import { sendMessage } from '../lib/messages'

// '' is a form waiting to be sent. 'empty' is a try with nothing written, 'busy' the rate limit.
type SendState = '' | 'empty' | 'sending' | 'sent' | 'busy' | 'failed'

const SHORTEST_MESSAGE = 2
const SUBJECT = 'Hello from your portfolio'

function BottleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <g transform="rotate(38 24 24)">
        <rect x="20" y="3" width="8" height="5" rx="1.5" fill="currentColor" />
        <path
          d="M19.5 9h9v6c4 2.5 6 6 6 10v14a5 5 0 0 1-5 5h-11a5 5 0 0 1-5-5V25c0-4 2-7.5 6-10z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <rect x="18" y="24" width="12" height="13" rx="1.5" fill="currentColor" />
      </g>
    </svg>
  )
}

/* A bottle that floats in the corner. Open it to write me a message. */
export function Bottle() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [from, setFrom] = useState('')
  const [state, setState] = useState<SendState>('')
  const button = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  // opening the box again after a message went out shows a fresh form, so a second message is possible
  const toggle = () => {
    if (!open && state === 'sent') setState('')
    setOpen((isOpen) => !isOpen)
  }
  // Escape closes the box and puts focus back on the bottle. Presses that come from the
  // "Look and sound" panel or the nav menu belong to them.
  useEscape(open, '.lab, .nav', () => {
    setOpen(false)
    button.current?.focus()
  })

  const subject = encodeURIComponent(SUBJECT)
  const mail = `mailto:${profile.email}?subject=${subject}&body=${encodeURIComponent(text)}`
  const send = async () => {
    // an empty message says so instead of doing nothing
    if (text.trim().length < SHORTEST_MESSAGE) {
      setState('empty')
      box.current?.focus()
      return
    }
    setState('sending')
    const result = await sendMessage(text, from)
    setState(result)
    if (result === 'sent') setText('')
  }

  const form = (
    <>
      <textarea
        ref={box}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setState('')
        }}
        placeholder="Write anything here"
        rows={4}
        autoFocus
        maxLength={2000}
        data-lenis-prevent
        aria-label="Your message"
        aria-invalid={state === 'empty'}
      />
      <input
        value={from}
        onChange={(e) => setFrom(e.target.value)}
        placeholder="Your name or email, if you want a reply"
        maxLength={200}
      />
      <button className="btn solid" onClick={send} disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending' : 'Send message'}
      </button>
      {state === 'empty' && <p role="status">Write a few words first.</p>}
      {state === 'busy' && (
        <p role="status">
          Too many messages just now. Try again in a minute, or <a href={mail}>send an email</a>.
        </p>
      )}
      {state === 'failed' && (
        <p role="status">
          It could not be sent from here. <a href={mail}>Send it by email instead</a>.
        </p>
      )}
    </>
  )

  return (
    <div className={`bottle ${open ? 'open' : ''}`}>
      {open && (
        <div className="bottle-panel" role="dialog" aria-label="Send me a message">
          <b>Send me a message</b>
          {state === 'sent' ? <p role="status">Sent. Thank you, I will read it soon.</p> : form}
          <div className="bottle-links">
            <a href={mail}>Email</a>
            <ExternalLink href={profile.github}>GitHub</ExternalLink>
            <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
            <ExternalLink href={profile.resume}>Resume</ExternalLink>
          </div>
        </div>
      )}
      <button
        className="bottle-btn"
        ref={button}
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? 'Close the message box' : 'Send me a message'}
      >
        {open ? <span>Close</span> : <BottleIcon />}
      </button>
    </div>
  )
}
