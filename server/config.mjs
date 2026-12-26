// Every setting of the server. This is the only file that reads process.env.
//
// Settings come from the environment:
//   PORT          default 7860 (what Hugging Face Spaces expects). 0 means "any free port".
//   HOST          default 0.0.0.0 so it can be reached from outside a container
//   ADMIN_TOKEN   the password for the admin routes. Without it they are switched off.
//   DATA_DIR      where content.json and messages.json are kept. Default ./server/data
//   GITHUB_USER   default Raghavendra1729-cell
//   GITHUB_TOKEN  optional, raises GitHub's hourly limit
//   REPOS         comma separated repo names /api/repo/:name may ask GitHub about.
//                 Default: the six project repos in src/data.ts.
//   CODEFORCES_HANDLE, LEETCODE_USER, ATCODER_USER, CODECHEF_USER   my handles, for /api/ratings
//   RESEND_API_KEY, NOTIFY_EMAIL   optional. With both set, every new message is also
//                 emailed to NOTIFY_EMAIL through resend.com. NOTIFY_FROM changes the sender.
//   TRUST_PROXY   how many proxies sit in front of the server. Default 0, which means the
//                 x-forwarded-for header is ignored. See clientIp() in http.mjs.
//   FRAME_ANCESTORS  which sites may show this one inside an iframe.
//                 Default: itself and huggingface.co, because a Space page is an iframe.
//
// These are only here so server/test.mjs can run without the real site, GitHub or coding sites:
//   DIST_DIR, GITHUB_API, CODEFORCES_API, LEETCODE_API, ATCODER_API, CODECHEF_URL, REQUEST_TIMEOUT_MS, ADMIN_LOCK_MS (how long wrong tokens count and
//   how long a lock lasts, default 10 minutes), GITHUB_CAP (GitHub calls an hour, default 50,
//   or 4000 with GITHUB_TOKEN), RESEND_API

import path from 'node:path'
import { fileURLToPath } from 'node:url'

const env = process.env
const here = path.dirname(fileURLToPath(import.meta.url))

const text = (name, fallback = '') => env[name] || fallback
// A setting that is missing, not a number or 0 gets the default.
const number = (name, fallback) => Number(env[name]) || fallback
const names = (value) => value.split(',').map((name) => name.trim()).filter(Boolean)

const DEFAULT_REPOS = 'Diablo,llm-gateway,sasta-ollama,Multithreaded-Http-Server,' +
  'placetrack-devops-capstone,WEB-AUTOMATION-AGENT'

const githubToken = text('GITHUB_TOKEN')

export const config = Object.freeze({
  // PORT is not read with number(), because 0 is a real choice here
  port: Number(env.PORT || 7860),
  host: text('HOST', '0.0.0.0'),
  adminToken: text('ADMIN_TOKEN'),
  dataDir: path.resolve(text('DATA_DIR', path.join(here, 'data'))),
  distDir: path.resolve(text('DIST_DIR', path.join(here, '..', 'dist'))),

  githubUser: text('GITHUB_USER', 'Raghavendra1729-cell'),
  githubToken,
  githubApi: text('GITHUB_API', 'https://api.github.com'),
  // GitHub allows 60 calls an hour without a token and 5000 with one. I stay under that.
  githubCallsPerHour: number('GITHUB_CAP', githubToken ? 4000 : 50),
  // /api/repo/:name only asks GitHub about these, plus the repos of a saved projects section.
  repos: Object.freeze(names(text('REPOS', DEFAULT_REPOS))),

  codeforcesApi: text('CODEFORCES_API', 'https://codeforces.com'),
  codeforcesHandle: text('CODEFORCES_HANDLE', 'Raghav1729420'),
  leetcodeApi: text('LEETCODE_API', 'https://leetcode.com'),
  leetcodeUser: text('LEETCODE_USER', 'Raghavendra-1729-cell'),
  atcoderApi: text('ATCODER_API', 'https://atcoder.jp'),
  atcoderUser: text('ATCODER_USER', 'Raghav1729'),
  codechefUrl: text('CODECHEF_URL', 'https://www.codechef.com'),
  codechefUser: text('CODECHEF_USER', 'raghav1729420'),

  resendApiKey: text('RESEND_API_KEY'),
  resendApi: text('RESEND_API', 'https://api.resend.com'),
  notifyEmail: text('NOTIFY_EMAIL'),
  notifyFrom: text('NOTIFY_FROM', 'Portfolio <onboarding@resend.dev>'),

  trustProxy: Math.max(0, Math.floor(number('TRUST_PROXY', 0))),
  frameAncestors: text('FRAME_ANCESTORS', "'self' https://huggingface.co https://*.huggingface.co"),
  requestTimeoutMs: number('REQUEST_TIMEOUT_MS', 30_000),
  adminLockMs: number('ADMIN_LOCK_MS', 10 * 60_000),
})
