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

test('rejects shadows across flat rules, CSS Nesting, @keyframes, @scope, data-URI filters, and vendor prefixes', () => {
  for (const badCss of [
    '.card { box-shadow: 0 4px 12px rgba(0,0,0,0.4); }',
    '.card { -webkit-box-shadow: 0 4px 12px #000; }',
    '.icon { filter: drop-shadow(0 2px 4px #000); }',
    '.x { filter: url("data:image/svg+xml;utf8,<svg/>") drop-shadow(0 2px 4px #000); }',
    '.card { &:hover { box-shadow: 0 4px 12px #000; } }',
    '.card { @media (min-width: 1px) { box-shadow: 0 4px 12px #000; } }',
    '@scope (.card) { box-shadow: 0 4px 12px #000; }',
    '@keyframes pop { from { box-shadow: 0 0 8px #000; } to { opacity: 1; } }',
    '@scope (.card) { :scope { box-shadow: 0 2px 4px #000; } }',
    '@starting-style { .card { box-shadow: 0 2px 4px #000; } }',
  ]) {
    assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n${badCss}\n` }).ok, false, badCss);
  }

  // Quoted semicolon inside content and custom properties must NOT false-positive
  const safeCss = `${stylesCss}\n.x { --box-shadow-note: none; }\n.x::before { content: "a; box-shadow: 0 0 0 #000"; }\n`;
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: safeCss }).ok, true);
});

test('enforces border-radius across longhands, nesting, keyframes, case-insensitive units, and tokensJson parity', () => {
  for (const badCss of [
    '.rogue { border-radius: 17px; }',
    '.rogue { border-radius: 17px }',
    '.rogue { border-radius: 12px / ; }',
    '.rogue { border-top-left-radius: 17px; }',
    '.rogue { border-start-start-radius: 25px; }',
    '.card { &:hover { border-radius: 17px; } }',
    '@keyframes k { to { border-radius: 17px; } }',
  ]) {
    assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n${badCss}\n` }).ok, false, badCss);
  }

  const validCss = `${stylesCss}\n.ok { BORDER-RADIUS: 12PX / 20PX !important; border-top-left-radius: 6px }\n`;
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: validCss }).ok, true);

  const mutatedTokens = structuredClone(tokensJson);
  mutatedTokens.radius.md = 16;
  assert.equal(verifyDesignContract({ designMd, tokensJson: mutatedTokens, stylesCss }).ok, false);
});

test('rejects swapped DESIGN.md pairs, nested/conditional :root overrides, and unbalanced CSS', () => {
  const swappedDoc = designMd
    .replace('| `--pro-bg` | `#070b14` |', '| `--pro-bg` | `#0d1526` |')
    .replace('| `--pro-surface` | `#0d1526` |', '| `--pro-surface` | `#070b14` |');
  assert.equal(verifyDesignContract({ designMd: swappedDoc, tokensJson, stylesCss }).ok, false);

  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n:root { --pro-bg: #ff0000 }\n` }).ok, false);
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `@media (min-width: 1px) { :root { --pro-bg: #ff0000 !important; } }\n${stylesCss}` }).ok, false);
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n:root { @media (min-width: 1px) { --pro-bg: #ff0000; } }\n` }).ok, false);
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n:root { & { --pro-bg: #ff0000; } }\n` }).ok, false);
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n.unclosed { color: red;\n` }).ok, false);
  assert.equal(verifyDesignContract({ designMd, tokensJson, stylesCss: `${stylesCss}\n.bad { content: "unclosed\nbox-shadow: 0 4px 12px #000; }\n` }).ok, false);

  const missingPrimDoc = designMd.replace('`8px`', 'eight-px');
  assert.equal(verifyDesignContract({ designMd: missingPrimDoc, tokensJson, stylesCss }).ok, false);
});

test('rejects negated, narrowed, non-universal, or fill-mode-none prefers-reduced-motion bypasses', () => {
  const withoutReduced = stylesCss.replace(
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\}\s*\}/,
    '',
  );
  for (const badReduced of [
    '@media (prefers-reduced-motion: reduce) {}\n.x { animation: none; transition: none; }',
    '@media not (prefers-reduced-motion: reduce) { * { animation: none; transition: none; } }',
    '@media (prefers-reduced-motion: reduce) and (max-width: 1px) { * { animation: none; transition: none; } }',
    '@media (prefers-reduced-motion: reduce) { * { animation: fade-up 240ms linear none; transition: none; } }',
    '@media (prefers-reduced-motion: reduce) { .unused { animation: none; transition: none; } }',
    '@media (prefers-reduced-motion: reduce) { @media (max-width: 1px) { * { animation: none; transition: none; } } }',
    '@media (prefers-reduced-motion: reduce) { .never-matches { * { animation: none; transition: none; } } }',
  ]) {
    assert.equal(
      verifyDesignContract({ designMd, tokensJson, stylesCss: `${withoutReduced}\n${badReduced}\n` }).ok,
      false,
      badReduced,
    );
  }
});
