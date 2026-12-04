# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## R3 Bio update — October 15, 2026

This release adds /bio/ to the previously published R1 site as a bounded incremental update, with a reimagined Banner.png and a warm first-person introduction for a team Dustin is assigned to lead. The direct user requests immediate publication after completion. The separate R2 full-portfolio candidate remains preserved for its own visual review. The new banner is an illustration, not a selected UI mockup; apply the existing R1 layout and component system. New personal leadership statements are user-directed or contextual inference. Keep historical Navy/GovCIO/education wording, concept-stage BEAT and awarded/completed credential distinctions. The user-supplied corporate Bio remains private and is not authenticated proof of its disputed current-status or operational/financial claims.

## Concept A go-live — December 1, 2026

The invented robot SVGs and `nova_azure_rigged_q.glb` must not ship. The Robot Bay uses `public/media/robots/nova-meshy-web.glb`, the clean NOVA posters `nova-poster-front.webp` and `nova-poster-back.webp`, and `public/media/prime-three-quarter.png` with no recolor. VERA is the game ring only: a 28-unit light-blue ring with a 9-unit lens, not a body. In the bay that ring is scaled and set on a light-blue stand whose foot meets the gold floor ring, so the assembly is about as tall as Prime and NOVA. The ring center stays near their chest line because the stand closes the gap; grounding wins if those two aims ever conflict. Her label is "Demo · Scripted on web". Do not call NOVA or VERA live AI, and do not use pronouns for NOVA.

The public page is the dual-mode Professional and Innovation Lab design. Professional wording follows the 2026-12-02 claims ledger rows the mock used, plus the same-day heading corrections: the Navy heading is "Air Traffic Controller, U.S. Navy" with the sub-line "Finished as Chief Air Traffic Controller." The NATTC heading is "NATTC training tour". Years stay in the year column. The GovCIO card heading is "GovCIO", the year column stays 2023 to 2026, and the line under the heading is "Project Manager, 2024 to 2026". Document titles are "Dustin S. Ford | Portfolio" and must not include the draft headline. Do not publish "Navy Chief Air Traffic Controller, 2002 to 2022" or "instructor tour". Do not put internal source captions on the page. The hero headline "Complex missions, kept on course." stays up and is still pending Dustin's OK. Quest Prime has no public link. NOVA and VERA are scripted web demos, not live AI, and link only to the public STARC web build. Azure DevOps Learning Hub status is Functional. Contact is the LinkedIn URL only.
