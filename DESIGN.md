# DESIGN.md — Numeric Design Token Contract

Single-source numeric constraints for `dustin-ford-portfolio` (`design/tokens.json` and `src/styles.css`). Color parity, radius bounds, shadow bans, reduced-motion, and contrast floors below are verified automatically by `npm run test:design` and `npm run test:contrast`.

## 1. Surface Depth (3 Levels Per Mode)

Depth is conveyed strictly through 3 discrete surface luminance steps per mode — never drop shadows.

| Level | Professional Mode (`pro`) | Hex | Innovation Lab Mode (`lab`) | Hex |
| --- | --- | --- | --- | --- |
| Level 0 (Canvas) | `--pro-bg` | `#070b14` | `--lab-void` | `#03050b` |
| Level 1 (Surface) | `--pro-surface` | `#0d1526` | `--lab-stage` | `#0a1830` |
| Level 2 (Raised) | `--pro-raised` | `#142038` | `--lab-panel` | `#0f1a33` |

## 2. Borders (1 Hairline + 1 Interactive Strong Per Mode)

| Role | Professional Mode (`pro`) | Hex | Innovation Lab Mode (`lab`) | Hex |
| --- | --- | --- | --- | --- |
| Primary hairline (`1px solid`) | `--pro-line` | `#2a3a5c` | `--lab-line` | `#31456e` |
| Strong interactive (`1px solid`) | `--pro-line-strong` | `#5a6f96` | `--lab-line-strong` | `#6a80ab` |

## 3. Text & Accent Tokens

| Role | Token (`pro` / `lab`) | Hex |
| --- | --- | --- |
| Primary ink | `--pro-text` / `--lab-text` | `#f2f6ff` |
| Secondary ink | `--pro-text-sec` / `--lab-text-sec` | `#c5d0e4` |
| Muted ink | `--pro-muted` / `--lab-muted` | `#a9b6ce` |
| Primary accent | `--pro-accent` / `--lab-accent` | `#5ee6ff` |
| Accent ink | `--pro-accent-ink` / `--lab-accent-ink` | `#03141b` |
| Secondary gold accent (`pro`) | `--pro-accent-2` | `#ffc24b` |
| Focus outline (`2px solid`, offset `2px`) | `--pro-focus` / `--lab-focus` | `#5ee6ff` |

## 4. Radii (1 Primary Card Radius + Bounded Scale)

- Primary card radius: `12px` (`radius.md`)
- Button / control radius: `10px` (`radius.btn`)
- Chip / status badge radius: `6px` (`radius.sm`)
- Bay / featured container radius: `20px` (`radius.lg`)
- Pill radius: `999px` (`radius.pill`)
- Approved CSS primitives only: `0`, `2px` (brand mark), `8px` (3D loading note), `50%` (floor ring)

No other `border-radius` literals are permitted in `src/styles.css`.

## 5. Elevation & Shadows

- `box-shadow`: `0` declarations permitted.
- `drop-shadow`: `0` declarations permitted.

## 6. Typography, Spacing & Accessibility Floors

- Fonts: `"Space Grotesk"` (display), `Inter` (body), `"JetBrains Mono"` (mono).
- Content width: `1200px` max (`20px` mobile gutter, `120px` desktop gutter at `1440px`).
- Spacing scale (`px`): `4, 6, 8, 10, 12, 16, 20, 24, 28, 32, 40, 48, 64, 80, 120`.
- Contrast floors (enforced by `scripts/check-contrast.mjs`):
  - Body text: `>= 7.0:1` (WCAG AAA)
  - Normal UI text: `>= 4.5:1` (WCAG AA)
  - Non-text edges / focus indicators: `>= 3.0:1`
- Reduced motion: `@media (prefers-reduced-motion: reduce)` MUST disable animations and transitions (`animation: none`, `transition: none`).
