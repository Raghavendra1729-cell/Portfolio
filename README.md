---
title: Portfolio
emoji: 🎹
colorFrom: yellow
colorTo: red
sdk: docker
app_port: 7860
pinned: false
---

# My portfolio

This is my personal site. It is one page with my projects, skills, experience and
competitive programming profiles.

I wanted it to feel alive, so a few things move and make sound:

- The big text on the cover stretches under the cursor.
- Project cards stack as you scroll. Click one and it flips to show how the project works and its latest commits from GitHub.
- The skills section is a keyboard. Every key is something I have built with. You can click a key or type on your own keyboard.
- The site has six looks and opens in Paper, a cream page with nothing falling. The other five are the four seasons (snow in winter, sakura petals in spring, rain in the monsoon, falling leaves in autumn) and Midnight. Each look has its own colours, song and click sound. You can pick any of them from "Look and sound", or press "Change theme" on the page. If you turn on Automatic there, the site follows the season of the calendar instead. When you reach the end of the page, the site moves on to the next look by itself.
- A small bottle floats in the corner. Open it to send me a message.

## How it is built

- React and TypeScript with Vite
- GSAP for the animations and Lenis for smooth scrolling
- Plain CSS, one file for each part of the page
- A small Node server with no packages. It serves the site, saves my content edits, stores messages and caches data from GitHub.

## Run it

```bash
npm install
npm run dev
```

To run it the way it is deployed, with the backend:

```bash
npm run build
ADMIN_TOKEN=pick-a-password npm start
```

Then open http://localhost:7860. The admin page is at `/admin`.

## Editing the content

All the text is in `src/content/content.ts`. I can also change it without touching the code
from the admin page, which saves each section through the backend.

## Music

The recorded tracks are free to use (CC0) and come from OpenGameArt. The details
are in `public/music/CREDITS.txt`. The click sounds and the other songs are made
in the browser with the Web Audio API.

Every look has its own few songs. On your first visit you hear the look's own
song, and on later visits one of the others, picked at random. When a song ends it
fades into the next one of the look. I measured how loud each file is and gave
each one its own volume, so none of them jumps out. A song you pick yourself in
"Look and sound" always wins.
