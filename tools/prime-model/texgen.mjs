// Body texture finishing rules (shared by the prototype and the final Unity texture generator).
// Each texel gets the posed world position of the body surface that uses it (rasterised from the Unity export's own
// mesh and UVs), and colour/smoothness changes are smooth functions of that position: upper body, legs, boots, head, chest.
export const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
export function posMap(pos, uv, idx, W) { // pos: Float32Array xyz world (glTF, floor y=0); uv: Float32Array (glTF uv, v down); idx: indices
  const map = new Float32Array(W * W * 3); const has = new Uint8Array(W * W);
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; const xs = [uv[a * 2] * W, uv[b * 2] * W, uv[c * 2] * W], ys = [uv[a * 2 + 1] * W, uv[b * 2 + 1] * W, uv[c * 2 + 1] * W];
    const d = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]); if (Math.abs(d) < 1e-12) continue; const e = -1.0 / Math.sqrt(Math.abs(d));
    const bx0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), bx1 = Math.min(W - 1, Math.ceil(Math.max(...xs)) + 1), by0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), by1 = Math.min(W - 1, Math.ceil(Math.max(...ys)) + 1);
    for (let yy = by0; yy <= by1; yy++) for (let xx = bx0; xx <= bx1; xx++) { const px = xx + 0.5, py = yy + 0.5;
      const l0 = ((xs[1] - px) * (ys[2] - py) - (xs[2] - px) * (ys[1] - py)) / d, l1 = ((xs[2] - px) * (ys[0] - py) - (xs[0] - px) * (ys[2] - py)) / d, l2 = 1 - l0 - l1;
      if (l0 < e || l1 < e || l2 < e) continue; const t = yy * W + xx; if (has[t] === 2) continue; const inside = l0 >= 0 && l1 >= 0 && l2 >= 0;
      for (let k = 0; k < 3; k++) map[t * 3 + k] = l0 * pos[a * 3 + k] + l1 * pos[b * 3 + k] + l2 * pos[c * 3 + k]; has[t] = inside ? 2 : 1; } }
  return { map, has };
}
export function weights(x, y) {
  const ax = Math.abs(x); const legAll = smooth(0.97, 0.87, y) * smooth(0.235, 0.195, ax); const bt = smooth(0.24, 0.13, y);
  const wL = legAll * (1 - bt), wB = legAll * bt; const wH = smooth(1.53, 1.59, y) * smooth(0.17, 0.13, ax);
  const wC = smooth(1.12, 1.2, y) * smooth(1.58, 1.5, y) * smooth(0.22, 0.18, ax) * (1 - wH);
  const wU = Math.max(0, 1 - wL - wB - wH - wC); return { upper: wU, legs: wL, boots: wB, head: wH, chest: wC };
}
const toL = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), toS = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export function hueSat(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const s = mx ? (mx - mn) / mx : 0; let h = 0;
  if (mx !== mn) { if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; h *= 60; if (h < 0) h += 360; } return [h, s]; }
// Navy weight: 1 for the paint's hue band, fading out at the edges (so gold, steel and black detail are untouched by navy gains).
export const navyW = (h, s) => (h > 195 && h < 250 && s > 0.2 ? Math.min(1, Math.min(h - 195, 250 - h) / 10, (s - 0.2) / 0.1) : 0);
// rgb: Uint8 buffer (sRGB, `ch` channels), texel grid W (rgb image may be a multiple of W). G: { region: { navy:[r,g,b], other } } linear gains.
export function colourise(rgb, IW, ch, pm, W, G) {
  const sc = IW / W; for (let y = 0; y < IW; y++) for (let x = 0; x < IW; x++) { const i = (y * IW + x) * ch; const t = Math.min(W - 1, Math.floor(y / sc)) * W + Math.min(W - 1, Math.floor(x / sc));
    const w = pm.has[t] ? weights(pm.map[t * 3], pm.map[t * 3 + 1]) : { upper: 1, legs: 0, boots: 0, head: 0, chest: 0 };
    const r = rgb[i] / 255, g = rgb[i + 1] / 255, b = rgb[i + 2] / 255; const [h, s] = hueSat(r, g, b); const nw = navyW(h, s);
    for (let k = 0; k < 3; k++) { let gn = 0; for (const [reg, wt] of Object.entries(w)) { if (!wt) continue; const R = G[reg]; gn += wt * (nw * R.navy[k] + (1 - nw) * R.other); }
      rgb[i + k] = Math.min(255, Math.round(toS(Math.min(1, toL([r, g, b][k]) * gn)) * 255)); } }
}
// Smoothness per region (multiplier on the source smoothness A in 0..1), clamped to 1.
export function smoothScale(x, y, has, S) { const w = has ? weights(x, y) : { upper: 1 }; let s = 0; for (const [reg, wt] of Object.entries(w)) s += wt * S[reg]; return s; }
// Metal floor per region (0..1, weighted by region): the texel's metal becomes max(source, floor). Absent = no change.
export function metalFloor(x, y, has, M) { if (!M) return 0; const w = has ? weights(x, y) : { upper: 1 }; let m = 0; for (const [reg, wt] of Object.entries(w)) m += wt * (M[reg] ?? 0); return m; }
