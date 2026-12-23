import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyDesignContract } from '../scripts/check-design-tokens.mjs';

const designMd = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
const tokensJson = JSON.parse(readFileSync(new URL('../design/tokens.json', import.meta.url), 'utf8'));
const stylesCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('live repository DESIGN.md, tokens.json, and src/styles.css pass numeric parity', () => {
  const res = verifyDesignContract({ designMd, tokensJson, stylesCss });
  assert.equal(res.ok, true, res.errors.join('\n'));
  assert.equal(res.checkedTokens, 23);
});

test('rejects box-shadow and drop-shadow regressions while allowing custom properties', () => {
  const withBoxShadow = stylesCss + '\n.card { box-shadow: 0 4px 12px rgba(0,0,0,0.4); }\n';
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: withBoxShadow }).ok, false);

  const withDropShadow = stylesCss + '\n.icon { filter: drop-shadow(0 2px 4px #000); }\n';
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: withDropShadow }).ok, false);

  const withCustomProp = stylesCss + '\n.x { --box-shadow-note: none; }\n';
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: withCustomProp }).ok, true);
});

test('enforces border-radius across shorthand, longhand, logical, semicolon-free, slash syntax, and tokensJson parity', () => {
  for (const badCss of [
    '.rogue { border-radius: 17px; }',
    '.rogue { border-radius: 17px }',
    '.rogue { border-top-left-radius: 17px; }',
    '.rogue { border-start-start-radius: 25px; }',
  ]) {
    const res = verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n${badCss}\n` });
    assert.equal(res.ok, false, `Expected failure for ${badCss}`);
  }

  // Valid elliptical slash syntax and !important with approved radii must pass
  const validSlash = `${stylesCss}\n.ok { border-radius: 12px / 20px !important; border-top-left-radius: 6px }\n`;
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: validSlash }).ok, true);

  // Mutating design/tokens.json radius must fail parity with DESIGN.md
  const mutatedTokens = structuredClone(tokensJson);
  mutatedTokens.radius.md = 16;
  const rMut = verifyDesignContract({ designMd, tokensJson: mutatedTokens, stylesCss });
  assert.equal(rMut.ok, false);
  assert.match(rMut.errors.join('\n'), /radius drift/);
});

test('rejects swapped DESIGN.md pairs, multi-:root overrides, and semicolon-free overrides', () => {
  // Swapping #070b14 and #0d1526 in DESIGN.md must fail paired check
  const swappedDoc = designMd
    .replace('| `--pro-bg` | `#070b14` |', '| `--pro-bg` | `#0d1526` |')
    .replace('| `--pro-surface` | `#0d1526` |', '| `--pro-surface` | `#070b14` |');
  const rSwap = verifyDesignContract({ designMd: swappedDoc, tokensJson, stylesCss });
  assert.equal(rSwap.ok, false);
  assert.match(rSwap.errors.join('\n'), /DESIGN\.md paired drift/);

  // Second :root block overriding --pro-bg must fail
  const multiRoot = `${stylesCss}\n:root { --pro-bg: #ff0000 }\n`;
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: multiRoot }).ok, false);

  // @media nested :root override must fail
  const mediaRoot = `${stylesCss}\n@media (prefers-color-scheme: dark) { :root { --pro-bg: #ff0000; } }\n`;
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: mediaRoot }).ok, false);
});

test('enforces balanced prefers-reduced-motion block and blocks empty-block bypass', () => {
  const withoutReduced = stylesCss.replace(
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\}\s*\}/,
    '',
  );
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: withoutReduced }).ok, false);

  // Empty reduced-motion block followed by unrelated animation:none rule must FAIL
  const emptyBypass = `${withoutReduced}\n@media (prefers-reduced-motion: reduce) {}\n.x { animation: none; transition: none; }\n`;
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: emptyBypass }).ok, false);
});
