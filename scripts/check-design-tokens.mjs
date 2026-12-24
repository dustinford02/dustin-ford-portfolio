import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CSS_PRIMITIVE_RADII = ['0', '2px', '8px', '50%'];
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

/** Quote-aware CSS comment stripper; fails closed on unclosed comments or unescaped newline-spanning strings. */
function stripCssComments(css) {
  let out = '';
  let i = 0;
  const len = css.length;
  let quote = null;
  while (i < len) {
    const ch = css[i];
    if (quote) {
      if (ch === '\n' || ch === '\r') return null; // CSS Syntax L3 <bad-string-token>
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += css[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) return null; // Unclosed comment
      out += ' ';
      i = end + 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

/**
 * Extract direct declarations (ignoring nested child `{...}` blocks) while respecting
 * quotes and parentheses so semicolons inside `url("data:...;...")` or `content: "a; b"` never split.
 */
function parseDirectDeclarations(blockBody) {
  const decls = [];
  let i = 0;
  const len = blockBody.length;
  let quote = null;
  let parenDepth = 0;
  let braceDepth = 0;
  let segStart = 0;

  function pushSegment(raw) {
    const part = raw.trim();
    if (!part) return;
    const colon = part.indexOf(':');
    if (colon === -1) return;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (prop && !prop.includes('{') && !prop.includes('}') && !prop.startsWith('@')) {
      decls.push({ prop, val });
    }
  }

  while (i < len) {
    const ch = blockBody[i];
    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i++;
      continue;
    }
    if (ch === '(') {
      parenDepth++;
      i++;
      continue;
    }
    if (ch === ')') {
      if (parenDepth > 0) parenDepth--;
      i++;
      continue;
    }
    if (ch === '{') {
      // Nested child block starts: discard its selector header and skip until matching `}`.
      braceDepth++;
      i++;
      while (i < len && braceDepth > 0) {
        const inner = blockBody[i];
        if (quote) {
          if (inner === '\\') {
            i += 2;
            continue;
          }
          if (inner === quote) quote = null;
        } else if (inner === '"' || inner === "'") {
          quote = inner;
        } else if (inner === '{') {
          braceDepth++;
        } else if (inner === '}') {
          braceDepth--;
        }
        i++;
      }
      segStart = i;
      continue;
    }
    if (ch === ';' && parenDepth === 0 && braceDepth === 0) {
      pushSegment(blockBody.slice(segStart, i));
      segStart = i + 1;
    }
    i++;
  }
  if (segStart < len) {
    pushSegment(blockBody.slice(segStart));
  }
  return decls;
}

/**
 * Recursive balanced-brace CSS block walker covering top-level rules, all nested at-rules
 * (`@media`, `@supports`, `@keyframes`, `@scope`, `@starting-style`, etc.), AND CSS Nesting.
 * Fails closed on unbalanced braces.
 */
function walkCssBlocks(css, onBlock, onError, depth = 0) {
  let i = 0;
  const len = css.length;

  function skipWs() {
    while (i < len && /\s/.test(css[i])) i++;
  }

  function readBlockBody() {
    const start = i + 1;
    let braceDepth = 0;
    let quote = null;
    while (i < len) {
      const ch = css[i];
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          const body = css.slice(start, i);
          i++;
          return body;
        }
      }
      i++;
    }
    return null;
  }

  while (i < len) {
    skipWs();
    if (i >= len) break;
    const headerStart = i;
    let quote = null;
    let parenDepth = 0;
    while (i < len) {
      const ch = css[i];
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '(') {
        parenDepth++;
      } else if (ch === ')') {
        if (parenDepth > 0) parenDepth--;
      } else if (ch === '{' || (ch === ';' && parenDepth === 0)) {
        break;
      } else if (ch === '}') {
        onError('Malformed CSS: unexpected closing brace.');
        return;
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
    if (body === null) {
      onError(`Malformed CSS: unclosed block '${header.slice(0, 60)}'.`);
      return;
    }
    onBlock(header, body, depth);
    // Recurse into ANY block whose body contains nested `{` (covers all @-rules AND CSS Nesting).
    if (body.includes('{')) {
      walkCssBlocks(body, onBlock, onError, depth + 1);
    }
  }
}

function parseDesignMdTokenPairs(designMd) {
  const pairs = new Map();
  const lines = designMd.split(/\r?\n/);
  const varRe = /`(--[a-z0-9-]+)`/gi;
  const hexRe = /`(#[0-9a-f]{6})`/gi;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) continue;
    const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;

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

function isUnconstrainedReducedMotionHeader(header) {
  return /^@media\s+(?:(?:all|screen)\s+and\s+)?\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)$/i.test(
    header.replace(/\s+/g, ' ').trim(),
  );
}

function isUniversalSelector(selector) {
  const parts = selector.split(',').map((s) => s.trim());
  return parts.some((p) => p === '*');
}

function isStrictNoneValue(val) {
  const cleaned = val.replace(/\s*!important\s*$/i, '').trim().toLowerCase();
  return cleaned === 'none';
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
  if (cleanCss === null) {
    return { ok: false, errors: ['Malformed CSS: unclosed /* comment block.'] };
  }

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
    const allMatches = [...designMd.matchAll(new RegExp(`\\\`([0-9]+px)\\\`\\s*\\(\\\`radius\\.${key}\\\`\\)`, 'gi'))];
    if (allMatches.length !== 1 || allMatches[0][1].toLowerCase() !== px) {
      errors.push(`DESIGN.md radius drift: expected unique '\`${px}\` (\`radius.${key}\`)' matching tokens.json.`);
    }
  }
  // Verify documented CSS primitives strictly within Section 4 (Radii) of DESIGN.md.
  const radiiSectionMatch = /##\s+4\.\s+Radii[\s\S]*?(?=\n##\s+|$)/i.exec(designMd);
  const radiiSection = radiiSectionMatch ? radiiSectionMatch[0] : '';
  for (const prim of CSS_PRIMITIVE_RADII) {
    if (!radiiSection.includes(`\`${prim}\``)) {
      errors.push(`DESIGN.md Section 4 radius primitive drift: missing '\`${prim}\`'.`);
    }
  }

  const topLevelRootVars = Object.create(null);
  const allRootVars = Object.create(null);
  let sawTopLevelRoot = false;
  let reducedAnimDisabled = false;
  let reducedTransDisabled = false;

  const radiusPropRe = /^(?:-webkit-)?border(?:-(?:top|bottom)-(?:left|right)|-(?:start|end)-(?:start|end))?-radius$/i;

  walkCssBlocks(
    cleanCss,
    (header, body, depth) => {
      if (header.startsWith('@') && depth === 0 && isUnconstrainedReducedMotionHeader(header)) {
        // Require universal `*` rule as a DIRECT child (innerDepth === depth + 1), never inside nested @media/@supports/@layer/.class.
        walkCssBlocks(
          body,
          (innerSel, innerBody, innerDepth) => {
            if (innerDepth !== depth + 1 || innerSel.startsWith('@') || !isUniversalSelector(innerSel)) return;
            for (const d of parseDirectDeclarations(innerBody)) {
              if (d.prop === 'animation' && isStrictNoneValue(d.val)) reducedAnimDisabled = true;
              if (d.prop === 'transition' && isStrictNoneValue(d.val)) reducedTransDisabled = true;
            }
          },
          (err) => errors.push(err),
          depth + 1,
        );
      }

      // Inspect direct declarations on EVERY block (including nested @media/@supports/@starting-style/@scope in CSS Nesting).
      const decls = parseDirectDeclarations(body);
      const isAtRule = header.startsWith('@');
      const isRoot = !isAtRule && isRootLikeSelector(header);
      if (isRoot && depth === 0) sawTopLevelRoot = true;

      for (const { prop, val } of decls) {
        // 1. Track governed custom properties and reject conditional/duplicate/scoped overrides regardless of block order.
        if (GOVERNED_VARS.has(prop)) {
          const lowerVal = val.replace(/\s*!important\s*$/i, '').trim().toLowerCase();
          if (isRoot && depth === 0) {
            if (prop in allRootVars && allRootVars[prop] !== lowerVal) {
              errors.push(`CSS duplicate/override conflict: ${prop} redefined as '${lowerVal}' (conflicts with '${allRootVars[prop]}').`);
            }
            topLevelRootVars[prop] = lowerVal;
            allRootVars[prop] = lowerVal;
          } else if (isRoot) {
            if (prop in allRootVars && allRootVars[prop] !== lowerVal) {
              errors.push(`CSS conditional override conflict: ${prop} overridden as '${lowerVal}' inside nested block.`);
            }
            allRootVars[prop] = lowerVal;
          } else {
            errors.push(`CSS scope violation: governed token ${prop} overridden in '${header}'.`);
          }
        }

        // 2. Shadow ban (covers box-shadow, -webkit-box-shadow, drop-shadow(); ignores --box-shadow custom props).
        if (prop === 'box-shadow' || prop === '-webkit-box-shadow') {
          errors.push(`Shadow violation: src/styles.css contains a ${prop} declaration in '${header}' (budget is 0).`);
        }
        if (/\bdrop-shadow\s*\(/i.test(val)) {
          errors.push(`Shadow violation: src/styles.css contains a drop-shadow() filter in '${header}' (budget is 0).`);
        }

        // 3. Bounded border-radius across shorthand, physical, logical, and -webkit- properties.
        if (radiusPropRe.test(prop)) {
          const stripped = val.replace(/\s*!important\s*$/i, '').trim();
          const halves = stripped.split('/');
          if (halves.length > 2 || halves.some((h) => !h.trim())) {
            errors.push(`Radius violation: malformed ${prop} syntax '${val}' (${header}).`);
            continue;
          }
          for (const half of halves) {
            for (const rawToken of half.trim().split(/\s+/)) {
              const token = rawToken.toLowerCase();
              if (!allowedRadii.has(token)) {
                errors.push(`Radius violation: unapproved ${prop} token '${rawToken}' in '${val}' (${header}).`);
              }
            }
          }
        }
      }
    },
    (err) => errors.push(err),
  );

  if (!sawTopLevelRoot) {
    errors.push('src/styles.css is missing a top-level :root custom property block.');
  }

  // 4. Strict 3-way PAIRED parity between DESIGN.md table rows, design/tokens.json, and top-level :root in src/styles.css.
  const designPairs = parseDesignMdTokenPairs(designMd);
  for (const [cssVar, mode, tokenKey] of TOKEN_PARITY_MAP) {
    const jsonHex = String(tokensJson.color?.[mode]?.[tokenKey] ?? '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(jsonHex)) {
      errors.push(`design/tokens.json missing valid hex for color.${mode}.${tokenKey}`);
      continue;
    }
    if (topLevelRootVars[cssVar] !== jsonHex) {
      errors.push(`CSS drift: top-level ${cssVar} is '${topLevelRootVars[cssVar] ?? 'missing'}', expected '${jsonHex}' from tokens.json.`);
    }
    const docHexes = designPairs.get(cssVar);
    if (!docHexes || docHexes.size !== 1 || !docHexes.has(jsonHex)) {
      const found = docHexes ? [...docHexes].join(', ') : 'missing';
      errors.push(`DESIGN.md paired drift: ${cssVar} is mapped to '${found}', expected '${jsonHex}'.`);
    }
  }

  // 5. Reduced-motion accessibility invariant.
  if (!reducedAnimDisabled || !reducedTransDisabled) {
    errors.push('Accessibility violation: unconstrained @media (prefers-reduced-motion: reduce) must set animation: none and transition: none on *.');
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
