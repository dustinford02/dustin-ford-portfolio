// Measure Quest Prime against the hero still (public/media/prime-three-quarter.png, sha256 ed4a684c…).
// Viewport matches the review: 390 CSS px, prefers-reduced-motion, SwiftShader, after View 3D.
// The rest pose is the viewer's rest yaw (-32°), the same three-quarter the still uses.
//
//   node tools/measure-prime-light.mjs           # score the page as it ships, write tools/prime-light-results.md
//   node tools/measure-prime-light.mjs --sweep   # also search exposure, environment, lights, and tone mapping
//
// Needs the dev server on http://127.0.0.1:5173 and Chrome. puppeteer-core is a devDependency.

import puppeteer from '../node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import {writeFileSync} from 'node:fs';

const sweep = process.argv.includes('--sweep');
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:5173/';

function median(values) {
  if (!values.length) return null;
  const copy = values.slice().sort((a, b) => a - b);
  return copy[Math.floor(copy.length / 2)];
}

// alphaMask: live WebGL frame (background alpha is 0). Otherwise a still on black.
export function scoreFigure(data, width, height, alphaMask, rects) {
  const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const hsv = (r, g, b) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return [h, max === 0 ? 0 : d / max, max];
  };
  const median = (values) => {
    if (!values.length) return null;
    const copy = values.slice().sort((a, b) => a - b);
    return copy[Math.floor(copy.length / 2)];
  };
  const mask = [];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    const on = alphaMask ? a >= 250 : (r + g + b) > 18;
    if (!on) continue;
    const [h, s, v] = hsv(r / 255, g / 255, b / 255);
    mask.push({i: i / 4, r, g, b, L: luma(r, g, b), h, s, v});
  }
  if (!mask.length) return null;
  let x0 = width;
  let y0 = height;
  let x1 = 0;
  let y1 = 0;
  for (const p of mask) {
    const x = p.i % width;
    const y = Math.floor(p.i / width);
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  const figH = Math.max(1, y1 - y0);
  const figW = Math.max(1, x1 - x0);
  const inBand = (p, yFrom, yTo, xFrom = 0, xTo = 1) => {
    const x = p.i % width;
    const y = Math.floor(p.i / width);
    return y >= y0 + figH * yFrom && y <= y0 + figH * yTo && x >= x0 + figW * xFrom && x <= x0 + figW * xTo;
  };
  const mean = (list, key) => list.reduce((sum, p) => sum + p[key], 0) / list.length;
  const navy = mask.filter((p) => p.h >= 200 && p.h <= 240 && p.s >= 0.2 && p.v >= 0.06 && p.v <= 0.55);
  const gold = mask.filter((p) => p.h >= 25 && p.h <= 48 && p.v >= 0.4);
  const hand = mask.filter((p) => (inBand(p, 0.50, 0.72, 0, 0.28) || inBand(p, 0.50, 0.72, 0.72, 1)) && p.r > 150 && p.g > 150 && p.b > 150 && p.s < 0.28);
  const clipped = hand.filter((p) => p.r >= 250 && p.g >= 250 && p.b >= 250);
  const rectStats = (rect) => {
    if (!rect) return {mean: null, n: 0, clip: null};
    let sum = 0;
    let n = 0;
    let clip = 0;
    const x0 = Math.max(0, rect.x0);
    const y0 = Math.max(0, rect.y0);
    const x1 = Math.min(width - 1, rect.x1);
    const y1 = Math.min(height - 1, rect.y1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (alphaMask && a < 200) continue;
        if (!alphaMask && r + g + b < 18) continue;
        sum += luma(r, g, b);
        n++;
        if (r >= 250 && g >= 250 && b >= 250) clip++;
      }
    }
    return {mean: n ? sum / n : null, n, clip: n ? clip / n : null};
  };
  // Hero still: the glowing strip, not a fixed fraction of the head (that landed on the jaw).
  const heroBand = () => {
    const rows = new Map();
    for (const p of mask) {
      const y = Math.floor(p.i / width);
      const x = p.i % width;
      if (y < y0 || y >= y0 + figH * 0.32) continue;
      if (x < x0 + figW * 0.3 || x > x0 + figW * 0.7) continue;
      const row = rows.get(y) || {sum: 0, n: 0};
      row.sum += p.L;
      row.n++;
      rows.set(y, row);
    }
    let best = null;
    for (const [y, row] of rows) {
      if (row.n > 8 && (!best || row.sum / row.n > best.mean)) best = {y, mean: row.sum / row.n};
    }
    if (!best) return null;
    const kept = mask.filter((p) => {
      const y = Math.floor(p.i / width);
      const x = p.i % width;
      return Math.abs(y - best.y) <= 4 && x > x0 + figW * 0.25 && x < x0 + figW * 0.75 && p.L > best.mean * 0.85;
    });
    if (!kept.length) return null;
    return {L: mean(kept, 'L'), r: mean(kept, 'r'), g: mean(kept, 'g'), b: mean(kept, 'b')};
  };
  const heroLens = () => {
    const chest = mask.filter((p) => inBand(p, 0.28, 0.46, 0.32, 0.68));
    if (!chest.length) return null;
    const peak = chest.reduce((a, b) => (a.L > b.L ? a : b));
    const px = peak.i % width;
    const py = Math.floor(peak.i / width);
    const disk = chest.filter((p) => {
      const x = p.i % width;
      const y = Math.floor(p.i / width);
      return (x - px) ** 2 + (y - py) ** 2 < 18 ** 2 && p.L > peak.L * 0.72;
    });
    if (!disk.length) return null;
    return {L: mean(disk, 'L'), r: mean(disk, 'r'), g: mean(disk, 'g'), b: mean(disk, 'b')};
  };
  const masked = (bits) => {
    if (!bits || bits.x0 != null) return null;
    let sum = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let n = 0;
    let clip = 0;
    for (let p = 0; p < bits.length; p++) {
      if (!bits[p]) continue;
      const i = p * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      sum += luma(r, g, b);
      sumR += r;
      sumG += g;
      sumB += b;
      n++;
      if (r >= 250 && g >= 250 && b >= 250) clip++;
    }
    return {mean: n ? sum / n : null, n, clip: n ? clip / n : null, r: n ? sumR / n : null, g: n ? sumG / n : null, b: n ? sumB / n : null};
  };
  const visorRect = masked(rects?.visorMask) || (rects?.visor ? rectStats(rects.visor) : null);
  const lensRect = masked(rects?.lensMask) || (rects?.lens ? rectStats(rects.lens) : null);
  const onGlow = (p) => !!(rects?.visorMask?.[p.i] || rects?.lensMask?.[p.i]);
  const spec = mask.filter((p) => p.L >= 185 && p.s < 0.2 && !(p.h >= 25 && p.h <= 48 && p.s > 0.25) && !inBand(p, 0.5, 0.72, 0, 0.28) && !inBand(p, 0.5, 0.72, 0.72, 1) && !onGlow(p));
  let edge = 0;
  let edgeN = 0;
  const at = (x, y) => {
    const i = (y * width + x) * 4;
    return luma(data[i], data[i + 1], data[i + 2]);
  };
  for (let k = 0; k < mask.length; k += 3) {
    const p = mask[k];
    const x = p.i % width;
    const y = Math.floor(p.i / width);
    if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) continue;
    edge += Math.hypot(at(x + 1, y) - at(x - 1, y), at(x, y + 1) - at(x, y - 1));
    edgeN++;
  }
  return {
    pixels: mask.length,
    luma: mean(mask, 'L'),
    sat: mean(mask, 's'),
    value: mean(mask, 'v'),
    navySat: median(navy.map((p) => p.s)),
    navyHue: median(navy.map((p) => p.h)),
    navyN: navy.length,
    goldSat: median(gold.map((p) => p.s)),
    goldValue: median(gold.map((p) => p.v)),
    goldN: gold.length,
    handClip: hand.length ? clipped.length / hand.length : 0,
    handN: hand.length,
    visor: visorRect ? visorRect.mean : heroBand()?.L,
    lens: lensRect ? lensRect.mean : heroLens()?.L,
    visorRgb: visorRect ? [visorRect.r, visorRect.g, visorRect.b] : (heroBand() && [heroBand().r, heroBand().g, heroBand().b]),
    lensRgb: lensRect ? [lensRect.r, lensRect.g, lensRect.b] : (heroLens() && [heroLens().r, heroLens().g, heroLens().b]),
    visorN: visorRect?.n ?? null,
    lensN: lensRect?.n ?? null,
    visorClip: visorRect?.clip ?? null,
    lensClip: lensRect?.clip ?? null,
    chromeN: spec.length,
    chromeLuma: spec.length ? mean(spec, 'L') : 0,
    chromePct: spec.length / mask.length,
    softness: edgeN ? edge / edgeN : 0,
  };
}

function round(n, digits = 3) {
  if (n == null || Number.isNaN(n)) return null;
  const m = 10 ** digits;
  return Math.round(n * m) / m;
}

function summarize(row) {
  return {
    luma: round(row.luma, 1),
    sat: round(row.sat),
    value: round(row.value),
    navySat: round(row.navySat),
    navyHue: round(row.navyHue, 1),
    goldSat: round(row.goldSat),
    goldValue: round(row.goldValue),
    handClip: round(row.handClip, 3),
    visor: round(row.visor, 1),
    lens: round(row.lens, 1),
    visorRgb: row.visorRgb?.map((n) => round(n, 0)),
    lensRgb: row.lensRgb?.map((n) => round(n, 0)),
    visorN: row.visorN,
    lensN: row.lensN,
    visorClip: round(row.visorClip, 3),
    lensClip: round(row.lensClip, 3),
    chromeN: row.chromeN,
    chromeLuma: round(row.chromeLuma, 1),
    chromePct: round(row.chromePct, 4),
    softness: round(row.softness, 2),
  };
}

function penalty(sample, hero) {
  const reasons = [];
  const lumaRatio = sample.luma / hero.luma;
  if (lumaRatio < 0.9 || lumaRatio > 1.1) reasons.push(`luma ${lumaRatio.toFixed(2)}x`);
  if (sample.navySat == null || sample.navySat < 0.56) reasons.push(`navy sat ${sample.navySat}`);
  if (sample.navyHue != null && Math.abs(sample.navyHue - hero.navyHue) > 8) reasons.push(`hue ${sample.navyHue}`);
  if (sample.goldSat == null || sample.goldSat < 0.5) reasons.push(`gold sat ${sample.goldSat}`);
  if (sample.goldValue != null && sample.goldValue > 0.72) reasons.push(`gold value ${sample.goldValue}`);
  if (sample.handClip > 0.02) reasons.push(`hands ${sample.handClip}`);
  if (sample.lens == null || Math.abs(sample.lens - hero.lens) > 6) reasons.push(`lens ${sample.lens}`);
  if (sample.visor == null || Math.abs(sample.visor - hero.visor) > 6) reasons.push(`visor ${sample.visor}`);
  if (hero.chromeN > 20 && sample.chromeN < hero.chromeN * 0.25) reasons.push(`chrome ${sample.chromeN}`);
  const lumaCost = Math.abs(Math.log(lumaRatio || 1));
  const navyCost = Math.max(0, 0.56 - (sample.navySat || 0));
  const goldCost = Math.max(0, 0.5 - (sample.goldSat || 0)) + Math.max(0, (sample.goldValue || 0) - 0.7);
  const clipCost = Math.max(0, sample.handClip - 0.02);
  const lensCost = Math.max(0, Math.abs((sample.lens || 0) - hero.lens) - 6) / 20;
  const visorCost = Math.max(0, Math.abs((sample.visor || 0) - hero.visor) - 6) / 20;
  return {
    hit: reasons.length === 0,
    reasons,
    cost: lumaCost * 4 + navyCost * 6 + goldCost * 3 + clipCost * 8 + lensCost + visorCost,
  };
}

const isMain = process.argv[1]?.endsWith('measure-prime-light.mjs');
if (isMain) {
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}]);
await page.setViewport({width: 390, height: 844, deviceScaleFactor: 1});
await page.goto(base, {waitUntil: 'networkidle0', timeout: 60000});

const hero = summarize(await page.evaluate(async (source) => {
  const score = new Function(`return (${source})`)();
  const img = new Image();
  img.src = '/media/prime-three-quarter.png';
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return score(image.data, image.width, image.height, false);
}, scoreFigure.toString()));

await page.evaluate(() => {
  document.querySelector('#robot-bay').scrollIntoView({block: 'center'});
  document.querySelector('.pedestal-prime .view-3d button').click();
});
await page.waitForFunction(() => document.querySelector('.pedestal-prime canvas')?.robotPixels, {timeout: 30000});
await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

async function measure(patch) {
  return summarize(await page.evaluate((source, next) => {
    const score = new Function(`return (${source})`)();
    const canvas = document.querySelector('.pedestal-prime canvas');
    if (next) canvas.robotCalibrate(next);
    const frame = canvas.robotPixels();
    return score(frame.data, frame.width, frame.height, true, frame);
  }, scoreFigure.toString(), patch));
}

const shipped = await measure(null);
const table = [{name: 'hero', ...hero}, {name: 'shipped', ...shipped, ...penalty(shipped, hero)}];
console.log(JSON.stringify(table, null, 2));

const tried = [];
if (sweep) {
  const tones = ['neutral', 'aces'];
  const exposures = [0.95, 1.05, 1.15, 1.3];
  const envs = [0.55, 0.85];
  const scales = [0.5, 0.7];
  const emissives = [1.0, 1.15, 1.3];
  for (const tone of tones) {
    for (const exposure of exposures) {
      for (const env of envs) {
        for (const lightScale of scales) {
          for (const emissive of emissives) {
            const patch = {tone, exposure, env, goldEnv: env, lightScale, lens: emissive, visor: emissive};
            const row = await measure(patch);
            const judge = penalty(row, hero);
            tried.push({patch, ...row, ...judge});
          }
        }
      }
    }
  }
  tried.sort((a, b) => a.cost - b.cost);
  console.log('BEST', JSON.stringify(tried.slice(0, 8).map((row) => ({...row.patch, luma: row.luma, navy: row.navySat, hue: row.navyHue, goldS: row.goldSat, goldV: row.goldValue, clip: row.handClip, lens: row.lens, visor: row.visor, hit: row.hit, cost: round(row.cost, 3)})), null, 2));
  const hits = tried.filter((row) => row.hit);
  console.log('HITS', hits.length);
}

await browser.close();

const rgb = (row, key) => (row[key] || []).map((n) => Math.round(n)).join(',');
const lines = [
  '# Prime lighting vs the hero still',
  '',
  'Generated by `node tools/measure-prime-light.mjs`. Do not edit by hand.',
  'Hero file: `public/media/prime-three-quarter.png` (sha256 prefix ed4a684c).',
  'Live frame: 390 CSS px, reduced motion, SwiftShader, rest yaw, after View 3D.',
  'Visor and lens are the mean colour of the HeadLightBand and PrimeChestLens mesh masks. The still uses the matching bright features.',
  'Luma is 0.299R+0.587G+0.114B. Navy is hue 200–240. Gold is hue 25–48 and value at least 0.4.',
  '',
  '| setting | luma | sat | value | navy sat | navy hue | gold sat | gold value | hand clip | visor rgb | lens rgb | chrome % | softness |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
];
for (const row of table) {
  lines.push(`| ${row.name} | ${row.luma} | ${row.sat} | ${row.value} | ${row.navySat} | ${row.navyHue} | ${row.goldSat} | ${row.goldValue} | ${row.handClip} | ${rgb(row, 'visorRgb')} | ${rgb(row, 'lensRgb')} | ${row.chromePct} | ${row.softness} |`);
}
if (tried.length) {
  lines.push('', '## Sweep, lowest cost first', '');
  lines.push('| tone | exposure | env | light | emissive | luma | navy sat | gold sat | visor | lens | hit |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
  for (const row of tried.slice(0, 8)) {
    const p = row.patch;
    lines.push(`| ${p.tone} | ${p.exposure} | ${p.env} | ${p.lightScale} | ${p.lens} | ${row.luma} | ${row.navySat} | ${row.goldSat} | ${row.visor} | ${row.lens} | ${row.hit ? 'yes' : row.reasons.join('; ')} |`);
  }
}
writeFileSync(new URL('./prime-light-results.md', import.meta.url), `${lines.join('\n')}\n`);
console.log(`wrote ${tried.length ? 'sweep and ' : ''}tools/prime-light-results.md`);
}
