# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## R3 Bio update — October 15, 2026

This release adds /bio/ to the previously published R1 site as a bounded incremental update, with a reimagined Banner.png and a warm first-person introduction for a team Dustin is assigned to lead. The direct user requests immediate publication after completion. The separate R2 full-portfolio candidate remains preserved for its own visual review. The new banner is an illustration, not a selected UI mockup; apply the existing R1 layout and component system. New personal leadership statements are user-directed or contextual inference. Keep historical Navy/GovCIO/education wording, concept-stage BEAT and awarded/completed credential distinctions. The user-supplied corporate Bio remains private and is not authenticated proof of its disputed current-status or operational/financial claims.

## Redesign candidate — November 28, 2026 (branch `redesign-2026-11-28`)

Full visual overhaul prepared for Dustin's review; do not merge to `main` until he approves. Aligned with the Figma concept (file ddHhSrwmIOXNlBUODEl0Oc, tokens "Portfolio / Color" Dark): bg `#0A0D14`, surface `#121826`, single accent `#5EEAD4`, subtle text `#8A95A8`, outline `#647089`. Space Grotesk headings, DM Sans body (existing "Portfolio Sans"), JetBrains Mono labels — both new fonts are self-hosted from `@fontsource/*` packages so the CSP `font-src 'self'` holds. The hero visual is `src/components/HeroField.jsx`, a dependency-free canvas wireframe sphere with orbit rings and a perspective grid (static frame under prefers-reduced-motion, paused off-screen). `scripts/optimize-images.mjs` (sharp) writes responsive WebP variants into `dist/client/media/` at build time; `src/components/Picture.jsx` consumes them. The Cloudflare Web Analytics beacon is in `index.html`; CSP in `public/_headers` and the Privacy page were updated to match. Bracketed `[Add …]` strings render as dashed placeholders and need Dustin's words. "Now in 3D." and the new hero intro need his OK. Do not add metrics, clients, or claims; keep the concept-stage BEAT and the awarded/completed credential distinctions.
