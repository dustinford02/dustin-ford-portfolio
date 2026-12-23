# Dustin S. Ford — personal portfolio

Live site: [dustin-ford-portfolio.dustinford02.workers.dev](https://dustin-ford-portfolio.dustinford02.workers.dev/)

A single-page portfolio: mission log, credentials, and personal projects.

## Local development

```bash
npm ci
npm run dev
```

## Cloud Agent preview and tests

For Cursor Cloud Agents, use Node 22 and run `npm ci` during setup. On boot,
`npm run dev -- --host 127.0.0.1 --strictPort` serves a local preview on port
5173. Run these commands from the repository root for the full test suite:

```bash
chrome="$(command -v google-chrome-stable || command -v google-chrome)" &&
  CHROME="$chrome" npm test
```

This uses the same Chrome lookup as CI. `puppeteer-core` needs an installed
browser; for a different location, use `CHROME=/path/to/chrome npm test`.
`npm test` builds via `pretest`, then runs the Sites worker, contrast, copy,
and browser tab checks. No separate build or running dev server is required.

## Build

```bash
npm run build
```

This produces the static assets in `dist/client`, which is the Wrangler assets directory in `wrangler.jsonc`.

## Deploy

```bash
npx wrangler deploy
```

The Worker name is `dustin-ford-portfolio`. Production deploys should come from the `main` branch via Cloudflare Workers Builds.
