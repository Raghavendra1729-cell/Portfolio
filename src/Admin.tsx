import { useEffect, useState } from 'react'
import { content } from './data'

type Message = { id: string; text: string; from: string; at: string }
const KEYS = Object.keys(content) as (keyof typeof content)[]

// Turns a failed answer from the backend into a sentence I can show on the page.
async function why(r: Response) {
  if (r.status === 429) {
    const wait = Number(r.headers.get('retry-after')) || 600
    return `Too many wrong tokens from this address. Try again in ${Math.ceil(wait / 60)} minute(s).`
  }
  if (r.status === 401) return 'That token is not right.'
  try {
    const body = await r.json()
    if (body?.error) return String(body.error)
  } catch {}
  return `The server answered ${r.status}.`
}

/* The admin page, at /admin. Each section of the site is edited as JSON and saved to the backend. */
export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('admin-token') ?? '')
  const [ok, setOk] = useState(false)
  const [note, setNote] = useState(() => {
    const n = sessionStorage.getItem('admin-note') ?? ''
    sessionStorage.removeItem('admin-note')
    return n
  })
  const [open, setOpen] = useState<string>(KEYS[0])
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(KEYS.map((k) => [k, JSON.stringify(content[k], null, 2)])),
  )
  const [messages, setMessages] = useState<Message[]>([])
  const [loadError, setLoadError] = useState('')
  const [asking, setAsking] = useState('') // the id of the message waiting for "Yes, delete"

  const auth = { Authorization: `Bearer ${token}` }

  const loadMessages = async () => {
    try {
      const r = await fetch('/api/messages', { headers: auth })
      if (!r.ok) return setLoadError(`Could not load the messages: ${await why(r)}`)
      setMessages(await r.json())
      setLoadError('')
    } catch {
      setLoadError('Could not load the messages: the backend did not answer.')
    }
  }

  const signIn = async () => {
    setNote((n) => n || 'Checking')
    try {
      const r = await fetch('/api/admin/check', { headers: auth })
      if (r.status === 429) return setNote(await why(r))
      const body = await r.json()
      if (!body.enabled) return setNote('The server has no ADMIN_TOKEN set, so saving is switched off.')
      if (!r.ok) return setNote('That token is not right.')
      sessionStorage.setItem('admin-token', token)
      setOk(true)
      setNote((n) => (n === 'Checking' ? '' : n))
      loadMessages()
    } catch {
      setNote('The backend is not running. Start it with: npm start')
    }
  }
  useEffect(() => {
    if (token) signIn()
  }, [])

  const save = async (key: string, value: unknown) => {
    setNote('Saving')
    let r: Response
    try {
      r = await fetch('/api/content', {
        method: 'PUT',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value }),
      })
    } catch {
      return setNote('Could not save: the backend did not answer.')
    }
    if (!r.ok) return setNote(`Could not save ${key}: ${await why(r)}`)
    if (value === null) {
      // the built-in text is only known after a fresh load, so load the page again
      sessionStorage.setItem('admin-note', `Removed your saved copy of ${key}. The built-in one is back.`)
      return location.reload()
    }
    setNote(`Saved ${key}. Reload the site to see it.`)
  }
  const saveDraft = (key: string) => {
    let value: unknown
    try {
      value = JSON.parse(drafts[key])
    } catch (e) {
      return setNote(`${key} is not valid JSON: ${(e as Error).message}`)
    }
    save(key, value)
  }

  const remove = async (id: string) => {
    setAsking('')
    setNote('Deleting')
    let r: Response
    try {
      r = await fetch(`/api/messages/${encodeURIComponent(id)}`, { method: 'DELETE', headers: auth })
    } catch {
      return setNote('Could not delete: the backend did not answer.')
    }
    // 404 means it is already gone, maybe deleted in another tab, so I take it off the list too
    if (r.ok || r.status === 404) setMessages((all) => all.filter((m) => m.id !== id))
    setNote(
      r.ok
        ? 'Deleted the message.'
        : r.status === 404
          ? 'That message was already deleted.'
          : `Could not delete: ${await why(r)}`,
    )
  }

  if (!ok)
    return (
      <main className="admin">
        <h1>Admin</h1>
        <p>Enter the admin token to edit the site.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            signIn()
          }}
        >
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Admin token"
            autoFocus
          />
          <button className="btn solid">Sign in</button>
        </form>
        <p role="status">{note}</p>
      </main>
    )

  return (
    <main className="admin">
      <h1>Admin</h1>
      <p>
        Pick a section, edit it and save. A saved section replaces the built-in one. "Use built-in" removes your saved
        copy.
      </p>
      <p role="status" className="admin-note">
        {note}
      </p>
      <div className="admin-tabs">
        {KEYS.map((k) => (
          <button key={k} className={open === k ? 'on' : ''} onClick={() => setOpen(k)}>
            {k}
          </button>
        ))}
        <button className={open === 'messages' ? 'on' : ''} onClick={() => setOpen('messages')}>
          messages ({loadError ? '?' : messages.length})
        </button>
      </div>
      {open === 'messages' ? (
        <>
          {loadError && (
            <p className="admin-error" role="alert">
              {loadError}{' '}
              <button className="btn" onClick={loadMessages}>
                Try again
              </button>
            </p>
          )}
          <ul className="admin-messages">
            {!loadError && messages.length === 0 && <li>No messages yet.</li>}
            {messages.map((m) => (
              <li key={m.id}>
                <b>{m.from || 'No name given'}</b>
                <time>{new Date(m.at).toLocaleString()}</time>
                <p>{m.text}</p>
                <div className="admin-msg-acts">
                  {asking === m.id ? (
                    <>
                      <span>Delete this message for good?</span>
                      <button className="btn solid" onClick={() => remove(m.id)}>
                        Yes, delete
                      </button>
                      <button className="btn" onClick={() => setAsking('')}>
                        Keep it
                      </button>
                    </>
                  ) : (
                    <button className="btn" onClick={() => setAsking(m.id)}>
                      Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <textarea
            spellCheck={false}
            value={drafts[open]}
            onChange={(e) => setDrafts({ ...drafts, [open]: e.target.value })}
          />
          <div className="acts">
            <button className="btn solid" onClick={() => saveDraft(open)}>
              Save {open}
            </button>
            <button className="btn" onClick={() => save(open, null)}>
              Use built-in
            </button>
            <a className="btn" href="/">
              Back to the site
            </a>
          </div>
        </>
      )}
    </main>
  )
}
