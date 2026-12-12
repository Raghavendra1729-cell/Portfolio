// Sending a message from the bottle to my backend.
export type SendResult = 'sent' | 'busy' | 'failed'

const TOO_MANY = 429

export async function sendMessage(text: string, from: string): Promise<SendResult> {
  try {
    const answer = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, from }),
    })
    // 429 means the backend's rate limit said no. Anything else that failed gets the email fallback.
    if (answer.status === TOO_MANY) return 'busy'
    return answer.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
