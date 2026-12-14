# dwainsnickles.github.io

[![Support this project on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/dwainhsnickles)
[![Donate on PayPal](https://img.shields.io/badge/PayPal-Donate-003087?logo=paypal&logoColor=white)](https://paypal.me/YTDPlatinum)

Personal site, served by GitHub Pages. Static HTML, CSS and JavaScript — no build step,
no framework, no cookies.

Page views come from a plain counter per page (Abacus, `abacus.jasoncameron.dev`) shown in the
footer. There is no account and no tracking cookie; to see every number at once, read
`https://abacus.jasoncameron.dev/get/dwainsnickles.github.io/<key>`, where the key is `home`,
`projects`, `about`, `contact`, `maxbox`, or `repo-<RepositoryName>` for an individual case study.
The tour video has its own play counter under `maxbox-plays`, so plays stay apart from page views.
Every APK download link on the site counts under `maxbox-apk` — the tour page and the downloads page.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Hero, featured repositories, recent-push index, capabilities |
| `projects.html` | Full repository index with search, category chips, language and sort |
| `repo.html` | Case study for one repository — `repo.html?r=<repo name>` |
| `about.html` | Profile, working rules, repo timeline, stack |
| `contact.html` | Channel links and a form that composes a prefilled GitHub issue |

## MaxBox rep comments

Reps write a comment on `maxbox.html#rep-comments`. The list shows on `maxbox-rep-comments.html`.
GitHub Pages cannot store text, so a small Cloudflare Worker in `worker/` does it, with a
key-value store. Set its URL once in `js/rep-api.js`. The worker steps are in `worker/README.md`.

## Layout

```
css/style.css            theme, components, responsive + reduced-motion rules
js/main.js               nav, scroll progress, reveals, hero console, canvas, contact form, APK clicks
js/rep-comments.js       rep comment form and comments list
js/rep-api.js            address of the comments worker (one value to set)
worker/                  Cloudflare Worker that stores the rep comments
js/repos.js              renders data/repos.json into the featured grid, index list, filters
downloads.html           the binary downloads page: portable builds and DLLs, no source archives
js/repo.js               renders one case study from data/repos.json + data/details.json
data/repos.json          generated repository index (committed)
data/details.json        hand-written case studies: summary, highlights, install steps, shots
assets/repos/            screenshots copied from the repositories themselves
assets/og-image.png      social share card (1200x630) for og:image / twitter:image
scripts/fetch-repos.mjs  regenerates data/repos.json from the GitHub API
scripts/fetch-shots.mjs  re-downloads the case-study screenshots
scripts/make-og-image.ps1 redraws assets/og-image.png with GDI+ (Windows PowerShell)
favicon.svg              diamond "D" mark
sitemap.xml              the five public pages, for search engines
robots.txt               allows crawling and points at the sitemap
stats.html               private, noindex view counts for every page (not linked or in the sitemap)
js/stats.js              reads every counter back and ranks the pages
```

Featured repositories open `repo.html?r=<repo name>`; everything else links straight to
GitHub. A repository only gets a case study when it has an entry in `data/details.json`,
so the page always has real copy, real install steps and screenshots that exist.

## Refresh the repository list

```bash
node scripts/fetch-repos.mjs
node scripts/fetch-shots.mjs
```

Add a `GITHUB_TOKEN` environment variable to avoid the unauthenticated rate limit. Curated
titles, descriptions, categories and the featured order live in the `OVERRIDES`, `FEATURED`
and `EXCLUDE` tables at the top of the script, so a refresh keeps the hand-written copy.
Private repositories omitted by GitHub's public API are kept in the `PENDING` table.

Repositories that are not on GitHub yet go in `PENDING`: they are merged into the index with
their curated copy, and the live API entry replaces them once they are pushed.

`.github/workflows/refresh-repos.yml` runs the same script every day at 06:17 UTC (and on
demand from the Actions tab), then commits `data/repos.json` if it changed. It uses the
workflow's own `GITHUB_TOKEN`, so there is nothing to configure. Because the script stamps
`generated` with the current date, a run normally produces a small daily commit even when no
repository changed — adjust the cron expression in that file if you would rather have it
less often.

## Local preview

`data/repos.json` is fetched at runtime, so serve the folder over HTTP rather than opening
the files directly:

```bash
python -m http.server 8000
# or
npx serve .
```

Then open <http://localhost:8000/>.

## Deploy

Commit and push to `main`; GitHub Pages publishes from the repository root.

## Support this project

If this project saved you some time, you can leave a tip at
[ko-fi.com/dwainhsnickles](https://ko-fi.com/dwainhsnickles) (cards, no account needed) or
[paypal.me/YTDPlatinum](https://paypal.me/YTDPlatinum). Bug reports and pull requests are welcome too.
