# Dustin S. Ford — personal portfolio

Live site: [dustin-ford-portfolio.dustinford02.workers.dev](https://dustin-ford-portfolio.dustinford02.workers.dev/)

A single-page portfolio: mission log, credentials, and personal projects.

## Local development

```bash
npm ci
npm run dev
```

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
