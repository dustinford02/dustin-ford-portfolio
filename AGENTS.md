# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## R3 Bio update — October 15, 2026

This release adds /bio/ to the previously published R1 site as a bounded incremental update, with a reimagined Banner.png and a warm first-person introduction for a team Dustin is assigned to lead. The direct user requests immediate publication after completion. The separate R2 full-portfolio candidate remains preserved for its own visual review. The new banner is an illustration, not a selected UI mockup; apply the existing R1 layout and component system. New personal leadership statements are user-directed or contextual inference. Keep historical Navy/GovCIO/education wording, concept-stage BEAT and awarded/completed credential distinctions. The user-supplied corporate Bio remains private and is not authenticated proof of its disputed current-status or operational/financial claims.

## Concept A go-live — December 1, 2026

The public page is the single-page Mission Control design. Ship the build spec's GO_LIVE_COPY and leave held career details out of the page, metadata, and source. The hero introduction is exactly: "I'm Dustin S. Ford. I spent over 20 years in the Navy, finishing as Chief Air Traffic Controller, and I have 15+ years leading people, projects and training across military and civilian work." The ServiceNow lab card links to https://dustinford02.github.io/servicenow-safety-app/demo/ . The Azure DevOps Learning Hub card links to https://dustinford02.github.io/azure-devops-learning-hub/ and shows Live with no pending note. Quest Prime has no follow link. The Navy Federal row shows the organization and dates only, with no job title.
