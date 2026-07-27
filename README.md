# iCarly Books

A dependency-free static web app: a kid-friendly book reader for iCarly fan-fiction
stories. All book text ships inside `books.js`; there is no backend and no build step.

## Features (built June 2026)

- Book selection screen, chapter navigation menu, continuous reading (5 pages at a
  time with a Continue Reading button)
- "Read to Me" text-to-speech: browser Web Speech API by default, with optional
  ElevenLabs voices — the user pastes their own API key in Settings (stored only in
  the browser's localStorage, never in this repo)
- Night mode, bookmarks, and achievements

## How to run

Open `index.html` directly in a browser, or serve the folder with any static file
server. No install needed.

## Key files

| File | What |
|---|---|
| `index.html` | App shell and modals |
| `app.js` | All app logic (reader, TTS, bookmarks, achievements) |
| `books.js` | The book content (large; generated/curated data file) |
| `styles.css` | Styling incl. night mode |
| `vercel.json` | Static Vercel deploy config (`{version: 2, public: true}`) |

## Status

Code is complete and syntax-clean (verified with `node --check`, 2026-07-25).
Pushed to GitHub (`dustinhubbard5/ICarlybook`). `vercel.json` suggests a Vercel
static deployment was intended, but there is no `.vercel/` project link in this
folder — TODO: confirm whether it is deployed and note the URL here.
