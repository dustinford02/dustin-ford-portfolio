# Dustin S. Ford — personal portfolio

Live site: [dustin-ford-portfolio.dustinford02.workers.dev](https://dustin-ford-portfolio.dustinford02.workers.dev/)

A personal portfolio of programs, learning, and technology work, including the Operating BEAT framework, project write-ups, writing, and a résumé.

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
