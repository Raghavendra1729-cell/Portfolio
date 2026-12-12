# How I deploy this

The site runs as a Docker Space on Hugging Face. It goes on my old Space, the one
that opens at `raghav-1729-portfolio.hf.space`. Hugging Face builds the `Dockerfile`
and starts the container.

## Files that matter

- `README.md`: the block at the very top tells Hugging Face this is a Docker Space on port 7860.
- `Dockerfile`: builds the site with `npm ci` and `npm run build`, then runs `server/index.mjs`.
- `.dockerignore`: keeps `node_modules`, `dist` and my local data out of the build.
- `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `src/`, `public/`: needed to build the site.
- `server/*.mjs`: the backend. `server/index.mjs` starts it and the files next to it do the work. It needs no packages. The tests (`server/test.mjs`, `server/test/`) and my local `server/data` are not uploaded.

## Upload

First I run `npm test`, `npx tsc --noEmit` and `npm run build` and check that all three pass.

Photos, music and the PDF are binary files. A plain `git push` to a Space refuses
them unless Git LFS is set up, so I use the `hf` tool. It handles them by itself.

```bash
hf auth login
SPACE=spaces/my-username/my-space-name     # the old Space, as shown in its URL on huggingface.co
hf upload $SPACE . . \
  --include "README.md" --include "Dockerfile" --include ".dockerignore" \
  --include "package.json" --include "package-lock.json" --include "index.html" \
  --include "vite.config.ts" --include "tsconfig.json" \
  --include "src/**" --include "public/**" --include "server/*.mjs" \
  --exclude "server/test.mjs" --exclude "server/test/**" --exclude "server/data/**" \
  --exclude "**/.DS_Store" --delete "*" \
  --commit-message "New portfolio"
```

`--delete "*"` removes the files of the old site that are not part of this upload.
The Space rebuilds on its own after the upload. The build log is in the Space's "Logs" tab.

## Settings in the Space (Settings, then "Variables and secrets")

| Name | Kind | Needed | What it is |
|---|---|---|---|
| `ADMIN_TOKEN` | secret | yes | The password for `/admin`. Make a long one: `openssl rand -hex 24`. Without it nothing can be saved. |
| `GITHUB_TOKEN` | secret | no | A GitHub token with no extra permissions. It raises GitHub's hourly limit. Without it the server makes at most 50 GitHub calls an hour, with it 4000. |
| `REPOS` | variable | no | Comma separated repo names the card backs may load from GitHub. The default is my six project repos. Repos in a saved projects section are added on their own. |
| `RESEND_API_KEY` | secret | no | A key from resend.com. With it and `NOTIFY_EMAIL`, every message from the bottle is also emailed to me. |
| `NOTIFY_EMAIL` | variable | no | The address those emails go to. On Resend's free sender it has to be the address I signed up with. |
| `DATA_DIR` | variable | no | Where saved content and messages are kept. The default is `/app/data`. |
| `TRUST_PROXY` | variable | no | Already `1` in the Dockerfile. It says one proxy (Hugging Face) is in front, so the message limit counts each visitor separately. |

## Storage

Content I save from `/admin` goes to `content.json` and visitor messages go to
`messages.json`. Both are in `DATA_DIR`.

By default that folder is inside the container. A Space loses its disk on every
restart and rebuild, so my edits and the messages would be gone. The site still
works then, it just shows the content from `src/data.ts`.

To keep them: make a storage bucket, attach it to the Space with the mount path
`/data` (Space settings), and set the variable `DATA_DIR=/data`. The server logs
one line at start that says which folder it uses and if it can write there.

## Check it after a deploy

```bash
URL=https://raghav-1729-portfolio.hf.space
curl -s $URL/health                    # {"ok":true}
curl -s $URL/api/content               # {} or my saved sections
curl -sI $URL/resume.pdf | head -1     # 200
curl -s -o /dev/null -w "%{http_code}\n" -H "Range: bytes=0-1" $URL/music/autumn.m4a   # 206
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" $URL/api/admin/check   # {"ok":true,"enabled":true}
curl -s $URL/robots.txt                # Disallow: /admin and Disallow: /api/
curl -sI $URL/admin | grep -i x-robots # X-Robots-Tag: noindex
```

Then I open the site and the browser console. The server sends a Content-Security-Policy, so
anything it blocks shows up there as an error.

If I type the admin token wrong 10 times, my address is locked out of `/admin` for 10 minutes.
Waiting is the only fix (or a restart of the Space).

Then I save one section in `/admin`, restart the Space and look if it is still there.

## Run the same container on my laptop

```bash
docker build -t portfolio .
docker run --rm -p 7860:7860 -e ADMIN_TOKEN=pick-a-password -v portfolio-data:/data -e DATA_DIR=/data portfolio
```

The site is then on http://localhost:7860. Ctrl+C stops it.
