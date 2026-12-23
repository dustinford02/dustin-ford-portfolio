import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ALLOWED_RADII = new Set(['0', '2px', '6px', '8px', '10px', '12px', '20px', '50%', '999px']);

const TOKEN_PARITY_MAP = [
  ['--pro-bg', 'pro', 'pro/bg'],
  ['--pro-surface', 'pro', 'pro/surface'],
  ['--pro-raised', 'pro', 'pro/raised'],
  ['--pro-line', 'pro', 'pro/line'],
  ['--pro-line-strong', 'pro', 'pro/lineStrong'],
  ['--pro-text', 'pro', 'pro/text'],
  ['--pro-text-sec', 'pro', 'pro/textSec'],
  ['--pro-muted', 'pro', 'pro/muted'],
  ['--pro-accent', 'pro', 'pro/accent'],
  ['--pro-accent-ink', 'pro', 'pro/accentInk'],
  ['--pro-accent-2', 'pro', 'pro/accent2'],
  ['--pro-focus', 'pro', 'pro/focus'],
  ['--lab-void', 'lab', 'lab/void'],
  ['--lab-stage', 'lab', 'lab/stage'],
  ['--lab-panel', 'lab', 'lab/panel'],
  ['--lab-line', 'lab', 'lab/line'],
  ['--lab-line-strong', 'lab', 'lab/lineStrong'],
  ['--lab-text', 'lab', 'lab/text'],
  ['--lab-text-sec', 'lab', 'lab/textSec'],
  ['--lab-muted', 'lab', 'lab/muted'],
  ['--lab-accent', 'lab', 'lab/accent'],
  ['--lab-accent-ink', 'lab', 'lab/accentInk'],
  ['--lab-focus', 'lab', 'lab/focus'],
];

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function parseRootVars(cleanCss) {
  const rootMatch = /:root\s*\{([\s\S]*?)\}/.exec(cleanCss);
  if (!rootMatch) return null;
  const vars = Object.create(null);
  const declRe = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = declRe.exec(rootMatch[1])) !== null) {
    vars[m[1].toLowerCase()] = m[2].trim().toLowerCase();
  }
  return vars;
}

/**
 * Deterministic verification that DESIGN.md, design/tokens.json, and src/styles.css
 * stay in strict numeric parity with zero drop shadows and bounded radii.
 */
export function verifyDesignContract({ designMd, tokensJson, stylesCss }) {
  const errors = [];
  if (typeof designMd !== 'string' || !designMd.trim()) {
    return { ok: false, errors: ['DESIGN.md is missing or empty.'] };
  }
  if (!tokensJson || typeof tokensJson !== 'object' || !tokensJson.color) {
    return { ok: false, errors: ['design/tokens.json is missing color tokens.'] };
  }
  if (typeof stylesCss !== 'string' || !stylesCss.trim()) {
    return { ok: false, errors: ['src/styles.css is missing or empty.'] };
  }

  const cleanCss = stripCssComments(stylesCss);
  const rootVars = parseRootVars(cleanCss);
  if (!rootVars) {
    errors.push('src/styles.css is missing a :root custom property block.');
  }

  // 1. Strict 3-way parity between DESIGN.md, design/tokens.json, and :root in src/styles.css.
  const lowerDesign = designMd.toLowerCase();
  for (const [cssVar, mode, tokenKey] of TOKEN_PARITY_MAP) {
    const jsonHex = String(tokensJson.color?.[mode]?.[tokenKey] ?? '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(jsonHex)) {
      errors.push(`design/tokens.json missing valid hex for color.${mode}.${tokenKey}`);
      continue;
    }
    if (rootVars && rootVars[cssVar] !== jsonHex) {
      errors.push(`CSS drift: ${cssVar} is '${rootVars[cssVar] ?? 'missing'}', expected '${jsonHex}' from tokens.json.`);
    }
    if (!lowerDesign.includes(cssVar) || !lowerDesign.includes(jsonHex)) {
      errors.push(`DESIGN.md drift: missing '${cssVar}' and/or '${jsonHex}'.`);
    }
  }

  // 2. Zero drop-shadow / box-shadow discipline.
  if (/\bbox-shadow\s*:/i.test(cleanCss)) {
    errors.push('Shadow violation: src/styles.css contains a box-shadow declaration (budget is 0).');
  }
  if (/\bdrop-shadow\s*\(/i.test(cleanCss)) {
    errors.push('Shadow violation: src/styles.css contains a drop-shadow() filter (budget is 0).');
  }

  // 3. Bounded numeric border-radius discipline.
  const radiusRe = /\bborder-radius\s*:\s*([^;{}]+);/gi;
  let rm;
  while ((rm = radiusRe.exec(cleanCss)) !== null) {
    const rawValue = rm[1].trim();
    const parts = rawValue.split(/\s+/);
    for (const part of parts) {
      if (!ALLOWED_RADII.has(part)) {
        errors.push(`Radius violation: unapproved border-radius token '${part}' in '${rawValue}'.`);
      }
    }
  }

  // 4. Reduced-motion accessibility invariant.
  const reducedMatch = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{([\s\S]*?)\}\s*\}/i.exec(cleanCss)
    || /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{([\s\S]*)/i.exec(cleanCss);
  if (!reducedMatch || !/animation\s*:\s*none/i.test(reducedMatch[1]) || !/transition\s*:\s*none/i.test(reducedMatch[1])) {
    errors.push('Accessibility violation: prefers-reduced-motion: reduce must disable animations and transitions.');
  }

  return { ok: errors.length === 0, errors, checkedTokens: TOKEN_PARITY_MAP.length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const designMd = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const tokensJson = JSON.parse(readFileSync(new URL('../design/tokens.json', import.meta.url), 'utf8'));
  const stylesCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const result = verifyDesignContract({ designMd, tokensJson, stylesCss });
  if (!result.ok) {
    for (const err of result.errors) console.error(`DESIGN FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`design token contract passed (${result.checkedTokens} tokens verified, 0 shadows, bounded radii)`);
}
