import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CSS_PRIMITIVE_RADII = new Set(['0', '2px', '8px', '50%']);
const EXPECTED_RADIUS_KEYS = ['sm', 'btn', 'md', 'lg', 'pill'];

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

const GOVERNED_VARS = new Set(TOKEN_PARITY_MAP.map(([cssVar]) => cssVar));

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Balanced-brace extractor for top-level and nested CSS blocks.
 * Returns { selector, body } pairs for every non-at-rule block AND
 * every @media block matching a predicate.
 */
function walkCssBlocks(css, onBlock) {
  let i = 0;
  const len = css.length;

  function skipWs() {
    while (i < len && /\s/.test(css[i])) i++;
  }

  function readBlockBody() {
    // Assumes css[i] === '{'
    const start = i + 1;
    let depth = 0;
    let inQuote = null;
    while (i < len) {
      const ch = css[i];
      if (inQuote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === inQuote) inQuote = null;
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          const body = css.slice(start, i);
          i++;
          return body;
        }
      }
      i++;
    }
    return null; // Unbalanced
  }

  while (i < len) {
    skipWs();
    if (i >= len) break;
    const headerStart = i;
    let inQuote = null;
    while (i < len) {
      const ch = css[i];
      if (inQuote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === inQuote) inQuote = null;
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === '{' || ch === ';') {
        break;
      }
      i++;
    }
    if (i >= len) break;
    const header = css.slice(headerStart, i).trim();
    if (css[i] === ';') {
      i++;
      continue;
    }
    const body = readBlockBody();
    if (body === null) break;
    onBlock(header, body);
    if (/^@(?:media|supports|layer|container|document)\b/i.test(header)) {
      walkCssBlocks(body, onBlock);
    }
  }
}

function parseDeclarations(blockBody) {
  const decls = [];
  // Split declarations cleanly; handles missing trailing semicolon on final declaration.
  const parts = blockBody.split(';');
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part || part.includes('{') || part.includes('}')) continue;
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (prop) decls.push({ prop, val });
  }
  return decls;
}

function parseDesignMdTokenPairs(designMd) {
  // Parse Markdown table rows and verify exact token/hex co-occurrence within a cell pair.
  const pairs = new Map();
  const lines = designMd.split(/\r?\n/);
  const varRe = /`(--[a-z0-9-]+)`/gi;
  const hexRe = /`(#[0-9a-f]{6})`/gi;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) continue;
    const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;

    // Pair each cell containing `--var` with the immediately following cell containing `#hex`.
    for (let idx = 0; idx < cells.length - 1; idx++) {
      const vars = [...cells[idx].matchAll(varRe)].map((m) => m[1].toLowerCase());
      const hexes = [...cells[idx + 1].matchAll(hexRe)].map((m) => m[1].toLowerCase());
      if (vars.length > 0 && hexes.length === 1) {
        for (const v of vars) {
          if (!pairs.has(v)) pairs.set(v, new Set());
          pairs.get(v).add(hexes[0]);
        }
      }
    }
  }
  return pairs;
}

function isRootLikeSelector(selector) {
  const parts = selector.split(',').map((s) => s.trim().toLowerCase());
  return parts.some((p) => p === ':root' || p === 'html');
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
  if (!tokensJson || typeof tokensJson !== 'object' || !tokensJson.color || !tokensJson.radius) {
    return { ok: false, errors: ['design/tokens.json is missing color or radius tokens.'] };
  }
  if (typeof stylesCss !== 'string' || !stylesCss.trim()) {
    return { ok: false, errors: ['src/styles.css is missing or empty.'] };
  }

  const cleanCss = stripCssComments(stylesCss);

  // Build allowed radius set directly from design/tokens.json + documented CSS primitives.
  const allowedRadii = new Set(CSS_PRIMITIVE_RADII);
  for (const key of EXPECTED_RADIUS_KEYS) {
    const num = tokensJson.radius[key];
    if (!Number.isInteger(num) || num < 0) {
      errors.push(`design/tokens.json missing valid integer radius.${key}.`);
      continue;
    }
    const px = `${num}px`;
    allowedRadii.add(px);
    const radiusDocRe = new RegExp(`\\\`${px}\\\`\\s*\\(\\\`radius\\.${key}\\\`\\)`, 'i');
    if (!radiusDocRe.test(designMd)) {
      errors.push(`DESIGN.md radius drift: missing '\`${px}\` (\`radius.${key}\`)' matching tokens.json.`);
    }
  }

  // Walk ALL CSS blocks (including nested @media) to inspect :root/html vars, radii, shadows, and reduced-motion.
  const rootVarValues = Object.create(null);
  let sawRootBlock = false;
  let reducedAnimDisabled = false;
  let reducedTransDisabled = false;

  const radiusPropRe = /^border(?:-(?:top|bottom)-(?:left|right)|-(?:start|end)-(?:start|end))?-radius$/i;

  walkCssBlocks(cleanCss, (header, body) => {
    if (/^@media\b/i.test(header)) {
      if (/\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(header)) {
        // Inspect declarations inside this balanced @media reduced-motion block only.
        walkCssBlocks(body, (_innerSel, innerBody) => {
          for (const d of parseDeclarations(innerBody)) {
            if (d.prop === 'animation' && /\bnone\b/i.test(d.val)) reducedAnimDisabled = true;
            if (d.prop === 'transition' && /\bnone\b/i.test(d.val)) reducedTransDisabled = true;
          }
        });
      }
      return;
    }
    if (header.startsWith('@')) return;

    const decls = parseDeclarations(body);
    const isRoot = isRootLikeSelector(header);
    if (isRoot) sawRootBlock = true;

    for (const { prop, val } of decls) {
      // 1. Track governed custom properties across EVERY :root / html block and detect conflicting overrides.
      if (GOVERNED_VARS.has(prop)) {
        const lowerVal = val.replace(/\s*!important\s*$/i, '').trim().toLowerCase();
        if (isRoot) {
          if (prop in rootVarValues && rootVarValues[prop] !== lowerVal) {
            errors.push(`CSS duplicate/override conflict: ${prop} redefined as '${lowerVal}' (was '${rootVarValues[prop]}').`);
          }
          rootVarValues[prop] = lowerVal;
        } else {
          errors.push(`CSS scope violation: governed token ${prop} overridden in selector '${header}'.`);
        }
      }

      // 2. Shadow ban (ignores custom properties like --box-shadow because prop === 'box-shadow').
      if (prop === 'box-shadow') {
        errors.push(`Shadow violation: src/styles.css contains a box-shadow declaration in '${header}' (budget is 0).`);
      }
      if (/\bdrop-shadow\s*\(/i.test(val)) {
        errors.push(`Shadow violation: src/styles.css contains a drop-shadow() filter in '${header}' (budget is 0).`);
      }

      // 3. Bounded border-radius across shorthand, physical longhands, and logical longhands.
      if (radiusPropRe.test(prop)) {
        const stripped = val.replace(/\s*!important\s*$/i, '').trim();
        const tokens = stripped.split(/\s*\/\s*|\s+/).filter(Boolean);
        if (tokens.length === 0) {
          errors.push(`Radius violation: empty ${prop} declaration in '${header}'.`);
        }
        for (const token of tokens) {
          if (!allowedRadii.has(token)) {
            errors.push(`Radius violation: unapproved ${prop} token '${token}' in '${val}' (${header}).`);
          }
        }
      }
    }
  });

  if (!sawRootBlock) {
    errors.push('src/styles.css is missing a :root custom property block.');
  }

  // 4. Strict 3-way PAIRED parity between DESIGN.md table rows, design/tokens.json, and :root in src/styles.css.
  const designPairs = parseDesignMdTokenPairs(designMd);
  for (const [cssVar, mode, tokenKey] of TOKEN_PARITY_MAP) {
    const jsonHex = String(tokensJson.color?.[mode]?.[tokenKey] ?? '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(jsonHex)) {
      errors.push(`design/tokens.json missing valid hex for color.${mode}.${tokenKey}`);
      continue;
    }
    if (rootVarValues[cssVar] !== jsonHex) {
      errors.push(`CSS drift: ${cssVar} is '${rootVarValues[cssVar] ?? 'missing'}', expected '${jsonHex}' from tokens.json.`);
    }
    const docHexes = designPairs.get(cssVar);
    if (!docHexes || docHexes.size !== 1 || !docHexes.has(jsonHex)) {
      const found = docHexes ? [...docHexes].join(', ') : 'missing';
      errors.push(`DESIGN.md paired drift: ${cssVar} is mapped to '${found}', expected '${jsonHex}'.`);
    }
  }

  // 5. Reduced-motion accessibility invariant.
  if (!reducedAnimDisabled || !reducedTransDisabled) {
    errors.push('Accessibility violation: @media (prefers-reduced-motion: reduce) must disable both animations and transitions.');
  }

  return { ok: errors.length === 0, errors, checkedTokens: TOKEN_PARITY_MAP.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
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
