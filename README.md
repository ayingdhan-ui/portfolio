# Dhan Aying — automation portfolio

Static portfolio site. Plain HTML, CSS and vanilla JS: no framework, no build step, no npm.
Open `index.html` in a browser to run it; push to `main` and Vercel deploys the folder as-is.

## Structure

```
index.html          page skeleton, meta and Open Graph tags, static copy
css/style.css       all styles; design tokens are CSS variables in :root
js/main.js          renders the project cards and fills the site links from content.js
js/demo-player.js   plays the chat replays in the card media
js/feed-player.js   plays the feed replay (card 05)
data/content.js     all editable content: links, featured workflows, other builds
data/demos.js       generated: chat replays (tools/build-demos.js)
data/feed-demos.js  generated: feed replay (tools/build-feed-demo.js)
data/canvases.js    generated: canvas sizes and camera paths (tools/build-canvas.js)
assets/workflows/   generated: workflow canvases as SVG (tools/build-canvas.js)
assets/cv/          your CV PDF
assets/thumbs/      optional screenshots
assets/og-image.png social preview image (placeholder, 1200×630)
demos/              importable demo workflows with sample data and a README each
tools/              the generators (Node, no dependencies) and tools/cv for the CV
```

## Add a workflow

Copy one object in `projects` in `data/content.js` and edit it. A new card renders; nothing else changes.

| Field | Notes |
|---|---|
| `num` | Badge text, e.g. `"04"` |
| `status` | Outlined pill, e.g. `"Live · self-hosted"` |
| `title`, `problem`, `built`, `result` | Card copy |
| `tools` | Array, shown joined with ` · ` |
| `loomUrl` | Loom share link. Converted to an embed automatically. Also used for "Watch demo →". Replaces the demo/canvas views |
| `demo` | Key of a replay: a chat in `data/demos.js` (e.g. `"parts-search"`) or a feed run in `data/feed-demos.js` (`"supplier-feed"`) |
| `canvas` | Workflow canvas SVG, e.g. `"assets/workflows/parts-search-bot.svg"`. With `demo`, a toggle switches between the two |
| `githubUrl` | Link for "View workflow JSON →" |
| `repoUrl` | Optional. Link for "Source code →" (the repo itself) |
| `thumb` | e.g. `"assets/thumbs/repair-kit-catalog.png"`. Shown when there's no `loomUrl` |

Media slot: `loomUrl` → embedded video, else `demo` / `canvas` → replay and workflow views, else `thumb` → screenshot,
else "Demo coming soon". An empty `githubUrl`, `repoUrl` or `loomUrl` hides its link.

## Card media

- **Demo** (cards 01, 02) is a chat replay, not a recording. `tools/build-demos.js` calls the bots' real `handle()`
  functions from the `daca-telegram-bots` repo with that repo's test fixtures (real part codes, made-up prices), so every
  reply on the page is what the code actually answers. The card says "Replay: real bot code, sample data".
- **Demo** (card 05) is a feed replay. `tools/build-feed-demo.js` runs the workflow's own Code nodes on the sample
  feed inside it and records where each CSV line went (Inventory, Error Log or skipped, with the reason).
  The card says "Replay: real workflow code, sample data".
- **n8n workflow** (cards 01–03, 05) is drawn from the exported workflow JSON by `tools/build-canvas.js`: every node at its
  saved position, every connection. It reads only node names, types, positions and connections, never parameters or
  credentials. On the card a camera follows the flow; "Open full size" opens the SVG.
- Anything that moves has a pause button, plays only while on screen, and stays still with reduced motion.

Rebuild after the bots or workflows change (paths are your local checkouts):

```
node tools/build-demos.js ../../daca-bots-public
node tools/build-canvas.js ../../daca-bots-public/n8n-workflows/repair-kit-bot.json assets/workflows/repair-kit-bot.svg "Repair Kit Catalog Bot"
node tools/build-canvas.js ../../daca-bots-public/n8n-workflows/parts-search-bot.json assets/workflows/parts-search-bot.svg "Parts Search Bot"
node tools/build-canvas.js ../workflows/03-research.json assets/workflows/ai-prospect-finder.svg "AI Prospect Finder · daily research run"
node tools/build-feed-demo.js demos/supplier-feed-processor/workflow.json
node tools/build-canvas.js demos/supplier-feed-processor/workflow.json assets/workflows/supplier-feed-processor.svg "Supplier Product Feed Processor"
```

## Change the accent colour

Edit `--accent` and `--accent-hover` in `:root` at the top of `css/style.css`.

## To fill in

All in `data/content.js` unless noted.

- [x] `site.email` — contact button text and `mailto:`
- [x] `site.github` — set to `https://github.com/ayingdhan-ui`
- [x] `site.linkedin` — contact LinkedIn button
- [x] `site.cvFile` — `assets/cv/Dhan-Anthony-Aying-CV.pdf`, printed from `tools/cv/cv.html` with `node tools/cv/build-cv.js`
- [ ] 01 Repair Kit Catalog Bot — `result`
- [x] 02 Parts Search Bot — `result` (from the measured speed-up in the `daca-telegram-bots` README)
- [ ] 03 AI Prospect Finder — `result`
- [ ] 04 Photo-to-Facebook Post Generator — `result`
- [ ] Optional: a real `loomUrl` per project. It replaces the replay/canvas views on that card
- [x] 01, 02 and 05 `demo` + `canvas`, 03 `canvas` — generated, see "Card media"
- [x] 05 Supplier Product Feed Processor — `result` (counts from running the workflow's code on its sample feed)
- [ ] 04 media — once the Photo-to-Facebook workflow exists, export it and run `tools/build-canvas.js`
- [x] 01 and 02 `githubUrl` / `repoUrl` — point at `ayingdhan-ui/daca-telegram-bots`
- [ ] 03 and 04 `githubUrl` — after the `n8n-automations` repo exists
- [ ] `assets/og-image.png` — replace the placeholder with a real 1200×630 image
- [x] `index.html` — `og:url`, `og:image` and `canonical` are absolute (`https://dhan-aying-portfolio.vercel.app/`). If the domain changes, update all three: link previews need absolute URLs, and these tags can't come from `content.js` because scrapers don't run JS.

## Deploy

Live at https://dhan-aying-portfolio.vercel.app/ — Vercel (Hobby, free), connected to this GitHub repo:

- Push to `main` → production deploy. Push any other branch → preview URL.
- Project settings: Framework preset **Other**, no build command, output directory = repo root.
- No `vercel.json` needed for a static site.
