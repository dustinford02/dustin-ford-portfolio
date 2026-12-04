# Current-state intake

Intake only. No app source, Wrangler, or Cloudflare config was changed to produce this file.

## Restore point

Recorded before this intake commit. Restoring the app means returning to these commits and leaving the two `docs/redesign/` files out.

| Checkpoint | SHA | Subject |
|---|---|---|
| `main` | `bffcac11b5c05478ce5b61d8d51e59b5566eb7ad` (`bffcac1`) | Remove temporary binary import workflow |
| Branch `cursor/mission-control-concept-a-b85e` head | `f2672dcccf1e88592ea34a6a0e22d1361dd62379` (`f2672dc`) | fix: allow Workers Builds to create a branch preview |

Evidence: `git rev-parse main` and `git rev-parse HEAD` in `/workspace` on 2026-12-02, before this docs commit. Draft PR: https://github.com/dustinford02/dustin-ford-portfolio/pull/1

## How to read the rows

| Column | Meaning |
|---|---|
| Status | What the checkout actually does today |
| Evidence | File, command, or URL that supports the row |
| Reuse | `reuse`, `adapt`, `retire`, or `unknown` for a later redesign |
| Correction | Change required before the item is safe to treat as current |
| Replacement | `keep`, `replace`, or `unknown` |

This inventory does not add professional facts. Career sentences below are quotations of files already in the repo.

## 1. Framework and build system

| Path | Type | Purpose | Status | Evidence | Dependencies | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|---|
| `package.json` | npm manifest | Names the app `dustin-ford-portfolio` `0.0.0`, private ESM | Current | `package.json` | npm | reuse | None | keep |
| `package.json` scripts | build scripts | `dev` = Vite; `build` = `vite build` then `scripts/prepare-sites-build.mjs` then `scripts/prerender.mjs`; `preview` = Vite preview; `test:sites` = node test of the worker | Current | `package.json` | Node | reuse | None | keep |
| dependencies | libraries | `react` 19.2.0, `react-dom` 19.2.0, `vite` 6.4.2, `@vitejs/plugin-react` 5.0.4 | Current | `package.json` | none beyond npm | reuse | None | keep |
| `wrangler` | devDependency | `^4.151.0` | Current | `package.json` | Cloudflare | reuse | None for intake | keep |
| `vite.config.mjs` | bundler config | Client build writes `dist/client`. Dev server binds `0.0.0.0` and allows `terminal.local` | Current | `vite.config.mjs` | Vite | reuse | None | keep |
| `src/main.jsx` | client entry | Hydrates `#root` when prerender filled it, otherwise creates a root. Imports only `App` and `styles.css` | Current | `src/main.jsx` | React 19 | reuse | None | keep |
| `src/entry-server.jsx` | SSR entry | `renderToString` of `App` for the prerender step. Re-exports `routes` and `titles` | Current | `src/entry-server.jsx` | `react-dom/server` | reuse | None | keep |
| `index.html` | HTML shell | Title, description, and Open Graph text for the Mission Control page. Loads `/fonts/fonts.css` and `/src/main.jsx`. Theme color `#070b14`. No analytics tag | Current | `index.html` | fonts CSS | adapt | Description is one career paragraph; a split site will need two descriptions | unknown |
| `scripts/prerender.mjs` | Node script | Second Vite build of the SSR entry, writes `dist/client/index.html` and `dist/client/404.html`, plus `sitemap.xml` and `robots.txt` | Current | `scripts/prerender.mjs` | `dist/ssr/entry-server.js` | adapt | Still contains an unused `/bio/` Open Graph branch that never runs because `routes` is only `/` | unknown |
| `scripts/prepare-sites-build.mjs` | Node script | Copies `worker/index.js` to `dist/server/index.js` and `.openai/hosting.json` to `dist/.openai/hosting.json` | Current | `scripts/prepare-sites-build.mjs` | those two inputs | reuse | None | keep |
| `scripts/fetch-fonts.mjs` | Node script | Downloads DM Sans and DM Serif Display and renames them Portfolio Sans / Portfolio Serif | Stale | `scripts/fetch-fonts.mjs` | network, Google Fonts | retire | Script no longer matches `public/fonts/fonts.css`, which is Space Grotesk, Inter, and JetBrains Mono | replace |
| `scripts/verify-site.mjs` | Node script | Checks a generated client against the old multi-page allowlist | Broken if run | `scripts/verify-site.mjs` lines 14–21 | `dist/client` and a path outside this repo | retire | Expects `work/`, `about/`, `writing/`, `resume/`, `contact/`, `privacy/`, `/bio` is absent from its list, and old `font-*.ttf` files | replace |
| `scripts/verify-live.mjs` | Node script | Fetches a live origin and compares every `dist/client` file byte for byte. Also checks CSP and that Cloudflare Web Analytics was not injected | Stale relative to the new file set | `scripts/verify-live.mjs` | a published HTTPS origin | adapt | Not wired to `npm test`. Will fail against production until production matches this branch | unknown |
| `scripts/compare-design.py`, `scripts/compare-design-final.py`, `scripts/refine.py` | local Python | Image diffs that read `../design` and `../evidence`, which are not in this checkout | Broken if run here | file headers | Pillow, sibling folders | retire | Paths are outside the repo | replace |
| `scripts/final-corrections.py` | local Python | Rewrites `src/App.jsx` for the old multi-page `ProjectList` | Dangerous if run | `scripts/final-corrections.py` | old `App.jsx` shape | retire | Do not run against Mission Control `App.jsx` | replace |

No UI framework beyond React. No router library. No CSS preprocessor. No component library. No test runner other than Node's built-in test runner.

## 2. Source structure

| Path | Type | Purpose | Status | Evidence | Dependencies | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|---|
| `src/App.jsx` | page module | The only rendered UI: header, home sections, 404, motion | Live | imported by `main.jsx` and `entry-server.jsx` | React | adapt | One file holds copy, motion, and layout | unknown |
| `src/styles.css` | stylesheet | Mission Control visual system | Live | imported by `main.jsx` | none | adapt | Tokens and motion are global | unknown |
| `src/Bio.jsx` | page module | Old `/bio/` introduction | Not routed | file exists; no import from `App.jsx` or `main.jsx` | `bio.json`, `bio.css`, old CSS classes | retire for the live shell; adapt the copy only after a fact check | Links to `/contact/`, `/work/`, and `/writing/`, which this branch does not prerender | unknown |
| `src/bio.json` | copy data | Bio paragraphs and three principles | Not routed | `src/bio.json` | `Bio.jsx` only | unknown | Not on the public page. Do not treat it as a second approved biography without a fact pass | unknown |
| `src/bio.css` | stylesheet | Bio page layout for the old editorial theme | Not routed | imported only by `Bio.jsx` | old class names such as `.page-intro` | retire | Those classes are not defined in current `styles.css` | replace |
| `src/article.json` | copy data | Preserved GovCIO Operating BEAT article | Not routed | `src/article.json`; no importer | none | unknown | Says the framework was "developed and applied". The live page says it has never been applied in a DoD or real program | unknown |
| `worker/index.js` | Worker | Forwards every request to `env.ASSETS` | Live | `worker/index.js` | Wrangler assets | reuse | Comment still says "each portfolio route is prerendered" while only `/` and 404 are | keep |
| `.openai/hosting.json` | hosting marker | `d1` and `r2` are null | Live | `.openai/hosting.json` | Sites packaging script | reuse | None | keep |
| `AGENTS.md` | agent notes | Prototype rules, R3 bio note from 2026-10-15, Concept A go-live note from 2026-12-01 | Current notes, mixed eras | `AGENTS.md` | none | adapt | R3 still describes `/bio/` as a published increment. This branch does not serve `/bio/` | unknown |
| `README.md` | repo readme | Points at the workers.dev production host and documents dev, build, and `npx wrangler deploy` | Current for this branch's intent | `README.md` | none | adapt | Production URL still serves whatever `main` last deployed, not this branch | keep |

## 3. Routes and navigation

| Path | Type | Purpose | Status | Evidence | Dependencies | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|---|
| `routes` export | route table | `['/']` only | Live | `src/App.jsx` | prerender | adapt | A professional / personal split does not exist | replace |
| `titles` export | document titles | `/` → `Dustin S. Ford — Complex missions, kept on course.` | Live | `src/App.jsx` | prerender | adapt | One title for the whole site | unknown |
| In-page nav | anchors | Mission log `#mission-log`, Credentials `#credentials`, Lab `#lab`, Contact `#contact` | Live | `Header` in `src/App.jsx` | none | adapt | No professional vs personal grouping | replace |
| LinkedIn controls | external links | `https://www.linkedin.com/in/dustin-s-ford/` on the nav button, hero, contact button, contact URL text, and footer | Live | `LINKEDIN` in `src/App.jsx` | LinkedIn | reuse | None recorded | keep |
| Mobile nav | disclosure | Button `aria-controls="site-nav"` toggles `.is-open`. Escape closes it. Resize to 980px closes it | Live | `Motion` in `src/App.jsx`, `public/no-script.css` | JS for toggle; noscript CSS shows links under 979px | reuse | None | keep |
| 404 | fallback page | Any path other than `/` renders "Page not found." inside the same header and footer | Live | `App` and `NotFound` in `src/App.jsx`; `dist/client/404.html` from prerender | Wrangler `not_found_handling: 404-page` | reuse | Old URLs such as `/bio/`, `/work/`, `/about/`, `/writing/`, `/resume/`, `/contact/`, `/privacy/` are not generated | unknown |
| `robots.txt` / `sitemap.xml` | crawl files | Allow all; sitemap lists only the site origin plus `/` | Live | `scripts/prerender.mjs` | site URL `https://dustin-ford-portfolio.dustinford02.workers.dev` | adapt | Sitemap will be wrong if the public host or routes change | unknown |
| Canonical | link tag | Prerender adds `rel=canonical` for `/` and `noindex` for `/404/` | Live | `scripts/prerender.mjs` | none | reuse | None | keep |

There is no client-side router. Hash links do not change the prerendered route.

## 4. Homepage

The homepage is the entire live site. Sections, in order, from `Home` in `src/App.jsx`:

| Section | id | What it shows | Status |
|---|---|---|---|
| Header | none | Brand "Dustin S. Ford", four anchors, LinkedIn | Live |
| Hero | none | Headline "Complex missions, kept on course.", the corrected intro sentence, two buttons, credential line, six stat cards | Live |
| Mission log | `mission-log` | Five role rows. Four are open `<details>`. The Navy Federal row is an `<article>` with no title and no detail | Live |
| Credentials | `credentials` | Six badges and one research bar for Operating BEAT | Live |
| Lab | `lab` | Status board, Quest Prime card, three project cards | Live |
| Contact | `contact` | LinkedIn only, plus the résumé-on-LinkedIn line | Live |
| Footer | none | "Dustin S. Ford · Project leader, Navy veteran, lifelong learner" and LinkedIn | Live |

Hero sentence, quoted from `src/App.jsx`: "I'm Dustin S. Ford. I spent over 20 years in the Navy, finishing as Chief Air Traffic Controller, and I have 15+ years leading people, projects and training across military and civilian work."

There is no separate professional homepage and no separate personal homepage.

## 5. Professional pages

| Item | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|
| Dedicated professional routes | Absent | `routes` is `['/']` | n/a | A professional area does not exist yet | replace |
| Mission log and credentials on `/` | Live, mixed into the single page | `src/App.jsx` `roles` and `credentials` | adapt | They sit in the same scroll as the lab | unknown |
| Operating BEAT research bar | Live one-liner | `src/App.jsx` research article | adapt | The longer article in `src/article.json` is not shown and disagrees on whether the framework was applied | unknown |
| Old `/bio/`, `/about/`, `/work/`, `/writing/`, `/resume/`, `/contact/`, `/privacy/` | Not generated | prerender uses `routes`; `Bio.jsx` is unimported | retire as routes | Bookmarks 404 | unknown |
| PDFs | On disk, not linked | `public/downloads/operating-beat-presentation.pdf` (1,340,877 bytes), `public/downloads/operating-beat-author-paper.pdf` (260,022 bytes) | unknown | `article.json` links the presentation PDF, but that JSON is not rendered | unknown |

## 6. Personal-project pages

| Item | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|
| Dedicated project routes | Absent | no `/work/` prerender | n/a | Projects are cards on `/` | unknown |
| Quest Prime card | Live, no outbound link | `src/App.jsx` | adapt | No public URL is rendered | unknown |
| AI agent fleet card | Live, no outbound link and no member names | `src/App.jsx` | adapt | Copy does not name Nova, VERA, or any other agent | unknown |
| ServiceNow lab card | Live link | href `https://dustinford02.github.io/servicenow-safety-app/demo/` | reuse | This repo does not contain that app's source | keep the link only if that URL stays the demo |
| Azure DevOps Learning Hub card | Live link, status text "Live" | href `https://dustinford02.github.io/azure-devops-learning-hub/` | reuse | This repo does not contain that app's source | keep the link only if that URL stays the hub |
| Old project images | Shipped, not referenced by `App.jsx` | `public/media/servicenow.png`, `public/media/learning-hub.png` | retire from the live page | Still copied into `dist/client` because they live in `public/` | unknown |

## 7. Quest Prime, Nova, Security+ hub, agents, robots

| Path | Type | Purpose | Status | Evidence | Dependencies | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|---|
| Quest Prime card | UI | Status "In progress", title, one sentence, three chips (Meta Quest, XR, AI assistant), figure image | Live on `/` | `src/App.jsx` | `prime-three-quarter.png` | adapt | No link. The figure is a still, not a 3D scene | unknown |
| `public/media/prime-three-quarter.png` | image | Live Quest Prime still, 1,174,516 bytes. sha256 `ed4a684c8de627dd81d215a1e242b3e2838c6bfc2c1804e76a2f9f9c38ababfb` | Live | `<img src="/media/prime-three-quarter.png">` in `src/App.jsx` | none | adapt | File is a still. It is not a model. The file bytes stay as they are | keep |
| AI agent fleet card | UI | Status "Running" and the sentence "A team of AI agents that help run my research and projects." | Live | `src/App.jsx` | CSS type only | adapt | Members are unnamed here | unknown |
| NOVA files | image and model | Read-only copy from FoxNet33: `C:\SBP\SecPlus_VR\_incoming_v18` and OneDrive `Meta Quest\meshy designs`. Not from Claude. License unverified | Present | `public/media/robots/nova-meshy-web.glb`, `nova-poster-front.webp`, `nova-poster-back.webp` | none in this repo | unknown | Do not treat the copy as a cleared license | keep the files read-only |
| VERA | inline ring on the Robot Bay | Name and "Demo · Scripted on web" | Live | `src/App.jsx` | none | adapt | The figure is the game ring, not a body. See `ROBOTS_EVIDENCE.md` | keep |
| Security+ / STARC hub | absent from this repo | n/a | Gap | no STARC source tree in `/workspace` | n/a | unknown | Do not copy that game into this repo during intake | unknown |

## 8. 3D models, images, video, animation

| Path | Type | Purpose | Status | Evidence | Dependencies | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|---|
| `public/media/robots/nova-meshy-web.glb` | 3D | NOVA web model | Present | file in `public/media/robots/` | meshopt decoder | unknown | Read-only copy from FoxNet33 (`C:\SBP\SecPlus_VR\_incoming_v18` and OneDrive `Meta Quest\meshy designs`). Not from Claude. The NOVA license is unverified | keep read-only |
| `*.mp4`, `*.webm`, `*.mov` | video | none found under `public/` or `src/` | Absent | file listing | n/a | n/a | No video | unknown |
| `prime-three-quarter.png` | image | Live Quest Prime still | Live | 1,174,516 bytes. sha256 `ed4a684c8de627dd81d215a1e242b3e2838c6bfc2c1804e76a2f9f9c38ababfb` | none | adapt | Still only. Not a model | keep |
| `nova-poster-front.webp`, `nova-poster-back.webp` | image | NOVA posters | Present | `public/media/robots/` | none | unknown | Same FoxNet33 read-only copy as the GLB. Not from Claude. The NOVA license is unverified | keep read-only |
| `servicenow-lab-demo_1200x750.webp` | image | ServiceNow card, lazy | Live | 39,236 bytes | none | reuse | None | keep |
| `azure-devops-hub_1200x750.webp` | image | Azure card, lazy | Live | 39,288 bytes | none | reuse | None | keep |
| `dustin-ford.jpg` | image | Old portrait | Unreferenced by `App.jsx` | 725,263 bytes; `Bio.jsx` still points at it | none | unknown | Not on the live page; still deployed from `public/` | unknown |
| `presentation.jpg` | image | Old presentation photo | Unreferenced by `App.jsx` | 1,396,059 bytes | none | unknown | Same | unknown |
| `conversation.jpg` | image | Old photo | Unreferenced by `App.jsx` | 3,821,214 bytes | none | unknown | Largest unused raster | unknown |
| `bio-banner.png` | image | Old bio illustration | Unreferenced by `App.jsx` | 2,694,631 bytes; `Bio.jsx` points at it | none | unknown | Same | unknown |
| `servicenow.png`, `learning-hub.png` | image | Older project shots | Unreferenced by `App.jsx` | 126,723 and 132,247 bytes | none | retire from the live set | Superseded by the webp files for the cards that are actually shown | unknown |
| `public/icons/*.svg` | icons | Menu, arrows, status dot, hero grid | Present | `public/icons/` | none | unknown | `App.jsx` inlines the arrow and menu paths. These files are not referenced by the JSX | unknown |
| Count-up | animation | Six stats animate when the console is 40% visible, 1200 ms, 80 ms stagger, cubic-bezier(0.16, 1, 0.3, 1) | Live if motion is allowed | `Motion` in `App.jsx` | `prefers-reduced-motion` | adapt | Final values are in the HTML | keep the reduced-motion behavior |
| Cursor grid | animation | Hero lines brighten in a 160px radius for a fine pointer | Live if motion is allowed | `.hero-grid` in `styles.css`, `Motion` | pointer events | adapt | Off for coarse pointers and reduced motion | unknown |
| Card tilt | animation | Quest Prime card tilts up to 8 degrees, perspective 900px | Live if motion is allowed | `data-tilt` and `Motion` | pointer events | adapt | Figure uses `translateZ(30px)` | unknown |
| Status pulse | animation | Opacity 1 to 0.4 over 2s on In progress and Running dots | Live if motion is allowed | `.dot-pulse` | CSS | adapt | Lab and Live dots do not pulse | keep |
| Timeline rail | animation | View-timeline scale when supported; otherwise scroll math | Live if motion is allowed | `.rail-fill` | CSS `animation-timeline` | adapt | Reduced motion keeps a 46% fill | unknown |
| Row entrance | animation | Roles fade and rise 16px on view timeline when supported | Live if motion is allowed | `@keyframes role-in` | CSS | adapt | Disabled under reduced motion | unknown |
| Details open | animation | `grid-template-rows` 200ms | Live if motion is allowed | `.role-panel` | native `<details>` | reuse | Navy Federal row is not a `<details>` because it has no detail text | keep |
| Arrow nudge | animation | 4px on hover and focus-visible | Live if motion is allowed | `.arrow` | CSS | reuse | None | keep |

## 9. Copy and career-data sources

All of these are files in this repo. They are not a new fact pass.

| Path | Type | Purpose | Status | Evidence | Dependencies | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|---|
| `src/App.jsx` `roles`, `credentials`, hero, contact | live copy | The only career and project sentences on the rendered page | Live | `src/App.jsx` | none | adapt | Navy Federal title and detail are empty strings on purpose | unknown |
| `AGENTS.md` Concept A section | policy note | Records the go-live sentence, the two project URLs, no Quest Prime link, and the Navy Federal row with no title | Current instruction | `AGENTS.md` | none | reuse as a constraint | None for intake | keep until a new fact pass replaces it |
| `src/bio.json` | unused copy | First-person bio, Navy 2002–2022, GovCIO summary, MBA, PMP 2024, doctoral coursework, AI4PI 2026 | Not rendered | `src/bio.json` | `Bio.jsx` | unknown | Do not merge into the live page without checking it against the go-live constraints | unknown |
| `src/Bio.jsx` aside | unused copy | Adds "Conferred May 2024" and "Awarded August 2024" | Not rendered | `src/Bio.jsx` | `bio.json` | unknown | Those month claims are not in `App.jsx` | unknown |
| `src/article.json` | unused preserved article | Operating BEAT article. `originalUrl` is `https://govcio.com/resources/article/improving-acquisition-timelines-with-the-operating-beat-framework/` | Not rendered | `src/article.json` | none | unknown | "developed and applied" conflicts with the live research sentence | unknown |
| `public/downloads/*.pdf` | binary documents | Presentation and author paper | Not linked from `App.jsx` | file listing | none | unknown | Text inside the PDFs was not re-read for this intake | unknown |

No CMS, no JSON API, and no database feed career data. `hosting.json` sets `d1` and `r2` to null.

## 10. Project docs

| Path | Type | Purpose | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|
| `README.md` | doc | How to install, build, and deploy | Current | `README.md` | adapt | Does not describe a professional / personal split | keep |
| `AGENTS.md` | doc | Agent constraints from R3 and Concept A | Current | `AGENTS.md` | adapt | Two eras in one file | unknown |
| `docs/` | docs tree | This intake is the first file under `docs/redesign/` | New with this intake | this directory | n/a | None | keep |
| Design-spec pack | absent | The Concept A build pack is not stored in this checkout | Gap | no `BUILD_SPEC.md` in the repo | unknown | Future redesign cannot assume the pack is in git | unknown |

## 11. Design tokens and theme

| Path | Type | Purpose | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|
| `src/styles.css` `:root` | CSS variables | Colors, spacing 4–120, radii 6/10/12/20, three font stacks | Live | lines 1–37 of `src/styles.css` | adapt | One dark theme only. No light theme and no token file outside CSS | unknown |
| Color tokens | values | `--color-bg #070b14`, `--color-surface #0d1526`, `--color-raised #142038`, `--color-stage #0a1830`, `--color-text #f2f6ff`, `--color-text-sec #c5d0e4`, `--color-muted #a9b6ce`, `--color-accent #5ee6ff`, `--color-accent-ink #03141b`, `--color-accent-2 #ffc24b`, `--color-line #2a3a5c`, `--color-ok #4ade80`, `--color-glow #3fd8ff`, `--color-black #000000` | Live | `src/styles.css` | adapt | No documented contrast table in the repo | unknown |
| Fonts | webfonts | Space Grotesk, Inter, JetBrains Mono, `font-display: swap`, unicode-range subsets in `public/fonts/fonts.css` | Live | `public/fonts/fonts.css`, OFL text files | reuse | `jetbrains-mono-var.ttf` is 187,208 bytes and is added for U+2190–21FF | unknown |
| `scripts/fetch-fonts.mjs` | theme helper | Still targets DM Sans / DM Serif | Stale | script text | retire | Running it would overwrite the Mission Control font CSS | replace |
| Theme switch | config | None | Absent | no `data-theme`, no second `:root` | n/a | A personal lab theme does not exist | unknown |

## 12. Accessibility

| Item | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|
| Language | `lang="en"` on the document | `index.html` | reuse | None | keep |
| Skip link | "Skip to content" targets `#content` | `App.jsx`, `.skip-link` | reuse | None | keep |
| Landmarks | `header`, `nav`, `main`, `footer`, sections with `aria-labelledby` | `App.jsx` | reuse | None | keep |
| Focus | `:focus-visible` is a 3px solid `#f2f6ff` outline, offset 3px. Mouse `:focus` clears the outline | `src/styles.css` | reuse | Primary-button text is `#03141b` on `#5ee6ff`; the ring is drawn outside the control | keep |
| Reduced motion | Global animation and transition cancel, plus the motion script bails out | `styles.css`, `Motion` | reuse | None | keep |
| Stats for assistive tech | Visible number is `aria-hidden` during count-up; a `.sr-only` sibling keeps the final value | `App.jsx` | reuse | None | keep |
| Timeline | Native `<details>` / `<summary>` for rows that have a detail paragraph | `App.jsx` | reuse | The Navy Federal row cannot expand | keep |
| Images | Quest Prime, ServiceNow, and Azure images have alt text. Decorative grid, dots, and the fleet type panel are `aria-hidden` or empty of meaning | `App.jsx` | adapt | Alt text describes the still; it is not a capability claim | keep |
| External links | `target="_blank"` and `rel="noopener noreferrer"` plus visually hidden "opens in a new tab" | `External` in `App.jsx` | reuse | None | keep |
| Menu button | `aria-expanded`, `aria-controls`, and an accessible name that switches between Open menu and Close menu | `Motion` | reuse | None | keep |
| Contrast audit file | Not in the repo | no `CONTRAST.md` | unknown | Do not assume the previous pack's ratios still match every new pair | unknown |

## 13. Analytics

| Item | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|
| Analytics snippet | None in source | `index.html` has no third-party script. CSP `connect-src 'self'` | reuse | None | keep |
| Cloudflare Web Analytics check | A live verifier looks for the absence of `static.cloudflareinsights.com` | `scripts/verify-live.mjs` | reuse | The check is not in `npm test` | keep the prohibition |
| Cookie banner / consent | None | no form and no analytics | n/a | None | keep |

## 14. Tests

| Path | Type | Purpose | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|
| `tests/sites-worker.test.mjs` | node:test | Worker returns the asset response, including a 404, and does not rewrite API or POST requests. One test checks that a prior build left `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json` | Current and passing when `npm run test:sites` is run after a build | `tests/sites-worker.test.mjs` | reuse | No component, copy, or visual test | keep |
| `scripts/verify-site.mjs` | script | Old page allowlist | Not in npm scripts; expected pages do not match this branch | file text | retire | Update or stop calling it | replace |
| `scripts/verify-live.mjs` | script | Byte-compare a deployed origin to `dist/client` | Not in npm scripts | file text | adapt | Will fail until the deployed file set matches | unknown |
| Playwright, Cypress, unit tests of `App.jsx` | absent | n/a | Gap | `package.json` scripts | n/a | No automated check of the Mission Control copy | unknown |

## 15. Deployment config

| Path | Type | Purpose | Status | Evidence | Reuse | Correction | Replacement |
|---|---|---|---|---|---|---|---|
| `wrangler.jsonc` | Worker config | Name `dustin-ford-portfolio`, account id present, compatibility date `2026-10-14`, `workers_dev` true, assets from `dist/client`, 404 page, trailing-slash HTML, empty `previews` object | Current on this branch | `wrangler.jsonc` | reuse | Empty `previews` exists so `npx wrangler preview` can run. This intake does not change it | keep |
| `public/_headers` | asset headers | CSP, `nosniff`, referrer policy, frame, permissions, cache on `/assets/*` and `/fonts/*` | Current | `public/_headers` | reuse | CSP blocks third-party fonts, images, and connect targets | keep |
| Production host named in README | URL | `https://dustin-ford-portfolio.dustinford02.workers.dev/` | Documented | `README.md` | n/a | This branch is not `main`. README says production deploys come from `main` | unknown |
| Branch preview | Workers Builds | Trigger deploy command is `npx wrangler preview` | Succeeded for `f2672dc` | Cloudflare build `fe15a8a0-eeef-4b93-9484-364dee4c8c2f` log: Preview URL `https://cursor-mission-control-concept-a-b85e-dustin-ford-portfolio.dustinford02.workers.dev` and unique URL `https://150f1108-dustin-ford-portfolio.dustinford02.workers.dev` | n/a | Both URLs answered HTTP 302 to Cloudflare Access on 2026-12-02, so an unauthenticated fetch does not return the HTML | unknown |
| `.gitignore` | git | Ignores `node_modules/`, `dist/`, `.wrangler/`, env files | Current | `.gitignore` | reuse | `dist/` is local build output, not source | keep |

## 16. Performance risks

| Risk | Why it matters | Evidence | Correction |
|---|---|---|---|
| Unused rasters in `public/` | `conversation.jpg` is 3.8 MB, `bio-banner.png` is 2.7 MB, `presentation.jpg` is 1.4 MB, the portrait is 725 KB. Vite copies all of `public/` into `dist/client` | file sizes from `find public` | Stop shipping files the page does not request, after a decision |
| Full JetBrains Mono variable font | 187,208 byte TTF downloaded for arrows U+2190–21FF | `public/fonts/fonts.css` and file size | Subset to the arrows actually used |
| Hero blur filters | Quest Prime glow uses `filter: blur(80px)` and a shadow uses `blur(10px)` | `styles.css` `.prime-glow`, `.prime-shadow` | Measure on a Quest-class device before adding more effects |
| Count-up and tilt | Main-thread work on scroll and pointer move | `Motion` in `App.jsx` | Already gated by reduced motion. No budget is written down |
| Lazy project images | ServiceNow and Azure images use `loading="lazy"` | `App.jsx` | Correct for below-the-fold cards. A full-page capture taken before scroll can show empty wells |
| No route splitting | One JS bundle for one page | Vite build of `App.jsx` | Fine until more pages exist |
| No image CDN or responsive `srcset` | Cards use one 1200×750 webp | `App.jsx` | Unknown until a layout needs smaller files |
| STARC phone bundle | Not part of this repo. The public page's module was about 10 MB when fetched | `https://dustinford02.github.io/starc-secplus/assets/index-BDuRbMRt.js` | Do not embed that bundle in the portfolio without a separate decision |

## 17. Broken or incomplete features

| Item | What is wrong | Evidence |
|---|---|---|
| Professional vs personal split | Not built. One scroll contains both | `src/App.jsx` |
| Quest Prime follow link | Omitted. Card has no href | `src/App.jsx` and `AGENTS.md` |
| AI agent fleet link and roster | Omitted. No names | `src/App.jsx` |
| Nova and VERA on this site | Not present in this repo | `src/` search; see `ROBOTS_EVIDENCE.md` |
| Old multi-page URLs | 404 | `routes` and `NotFound` |
| `Bio.jsx` / `bio.css` | Unmounted, and `bio.css` depends on classes the live stylesheet does not define | imports |
| `article.json` vs live BEAT line | Unused file says the framework was applied. Live research bar says it has never been applied in a DoD or real program | both files |
| `verify-site.mjs` | Allowlist is the pre-Mission Control site | script lines 14–21 |
| `fetch-fonts.mjs` | Downloads a retired font pair | script |
| `final-corrections.py` and the compare scripts | Target the old page or folders that are not in this checkout | script text |
| Preview HTML | Preview host redirects to Cloudflare Access | curl of the preview URL on 2026-12-02 |
| 3D, video, and a personal-lab theme | Absent | file listing and `styles.css` |
| Automated UI or copy tests | Absent | `package.json` |

## 18. Gaps that block a redesign

1. This repo has no source for Nova or VERA. Their evidence is outside the portfolio tree.
2. Quest Prime has a still and one sentence, not a scene, a rig, or a public build.
3. The live page does not say which agents are in the "AI agent fleet".
4. Career copy exists in three places (`App.jsx`, `bio.json`, `article.json`) and they do not all agree.
5. There is no design-token file beyond one CSS `:root`, and no second theme.
6. Unused public binaries would ship with any deploy of this branch.
7. The Concept A build pack is not in git, so a later visual pass cannot diff against it from the repo alone.
