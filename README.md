# Dhan Aying — automation portfolio

Static portfolio site. Plain HTML, CSS and vanilla JS: no framework, no build step, no npm.
Open `index.html` in a browser to run it; push to `main` and Vercel deploys the folder as-is.

## Structure

```
index.html          page skeleton, meta and Open Graph tags, static copy
css/style.css       all styles; design tokens are CSS variables in :root
js/main.js          renders the project cards and fills the site links from content.js
data/content.js     all editable content: links, featured workflows, other builds
assets/cv/          your CV PDF
assets/thumbs/      n8n canvas screenshots
assets/og-image.png social preview image (placeholder, 1200×630)
```

## Add a workflow

Copy one object in `projects` in `data/content.js` and edit it. A new card renders; nothing else changes.

| Field | Notes |
|---|---|
| `num` | Badge text, e.g. `"04"` |
| `status` | Outlined pill, e.g. `"Live · self-hosted"` |
| `title`, `problem`, `built`, `result` | Card copy |
| `tools` | Array, shown joined with ` · ` |
| `loomUrl` | Loom share link. Converted to an embed automatically. Also used for "Watch demo →" |
| `githubUrl` | Link for "View workflow JSON →" |
| `repoUrl` | Optional. Link for "Source code →" (the repo itself) |
| `thumb` | e.g. `"assets/thumbs/repair-kit-catalog.png"`. Shown when there's no `loomUrl` |

Media slot: `loomUrl` → embedded video, else `thumb` → screenshot, else "Demo coming soon".
An empty `githubUrl`, `repoUrl` or `loomUrl` hides its link.

## Change the accent colour

Edit `--accent` and `--accent-hover` in `:root` at the top of `css/style.css`.

## To fill in

All in `data/content.js` unless noted.

- [ ] `site.email` — `[MY EMAIL]` (contact button text and `mailto:`)
- [x] `site.github` — set to `https://github.com/ayingdhan-ui`
- [ ] `site.linkedin` — `[LINKEDIN URL]` (contact LinkedIn button)
- [ ] `site.cvFile` — `[CV FILENAME].pdf`, then drop that PDF into `assets/cv/`
- [ ] 01 Repair Kit Catalog Bot — `result`
- [x] 02 Parts Search Bot — `result` (from the measured speed-up in the `daca-telegram-bots` README)
- [ ] 03 AI Prospect Finder — `result`
- [ ] 04 Photo-to-Facebook Post Generator — `result`
- [ ] Each project's `loomUrl` (4)
- [x] 01 and 02 `githubUrl` / `repoUrl` — point at `ayingdhan-ui/daca-telegram-bots`
- [ ] 03 and 04 `githubUrl` — after the `n8n-automations` repo exists
- [ ] Each project's `thumb` (4) — screenshots in `assets/thumbs/`
- [ ] `assets/og-image.png` — replace the placeholder with a real 1200×630 image
- [x] `index.html` — `og:url`, `og:image` and `canonical` are absolute (`https://dhan-aying-portfolio.vercel.app/`). If the domain changes, update all three: link previews need absolute URLs, and these tags can't come from `content.js` because scrapers don't run JS.

## Deploy

Live at https://dhan-aying-portfolio.vercel.app/ — Vercel (Hobby, free), connected to this GitHub repo:

- Push to `main` → production deploy. Push any other branch → preview URL.
- Project settings: Framework preset **Other**, no build command, output directory = repo root.
- No `vercel.json` needed for a static site.
