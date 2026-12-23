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

test('rejects box-shadow and drop-shadow regressions', () => {
  const withBoxShadow = stylesCss + '\n.card { box-shadow: 0 4px 12px rgba(0,0,0,0.4); }\n';
  const res1 = verifyDesignContract({ designMd, tokensJson, stylesCss: withBoxShadow });
  assert.equal(res1.ok, false);
  assert.match(res1.errors.join('\n'), /box-shadow/);

  const withDropShadow = stylesCss + '\n.icon { filter: drop-shadow(0 2px 4px #000); }\n';
  const res2 = verifyDesignContract({ designMd, tokensJson, stylesCss: withDropShadow });
  assert.equal(res2.ok, false);
  assert.match(res2.errors.join('\n'), /drop-shadow/);
});

test('rejects unapproved ad-hoc border-radius values', () => {
  const badRadius = stylesCss + '\n.rogue { border-radius: 17px; }\n';
  const res = verifyDesignContract({ designMd, tokensJson, stylesCss: badRadius });
  assert.equal(res.ok, false);
  assert.match(res.errors.join('\n'), /17px/);
});

test('rejects color token drift between styles.css, tokens.json, and DESIGN.md', () => {
  const driftedCss = stylesCss.replace('--pro-bg: #070b14;', '--pro-bg: #000000;');
  const res1 = verifyDesignContract({ designMd, tokensJson, stylesCss: driftedCss });
  assert.equal(res1.ok, false);
  assert.match(res1.errors.join('\n'), /CSS drift: --pro-bg/);

  const driftedDoc = designMd.replace('#070b14', '#111111');
  const res2 = verifyDesignContract({ designMd: driftedDoc, tokensJson, stylesCss });
  assert.equal(res2.ok, false);
  assert.match(res2.errors.join('\n'), /DESIGN\.md drift/);
});

test('rejects missing reduced-motion rule', () => {
  const noReduced = stylesCss.replace(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*$/, '');
  const res = verifyDesignContract({ designMd, tokensJson, stylesCss: noReduced });
  assert.equal(res.ok, false);
  assert.match(res.errors.join('\n'), /prefers-reduced-motion/);
});
