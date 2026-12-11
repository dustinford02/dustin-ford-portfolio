// Generates the finished PrimeBody textures for the Unity copy project (2026-12-10) from the project's own source
// textures and the body mesh/UVs of the Unity web export (same body, same pose). Writes PNGs into the Unity project:
//   PrimeBody_BaseColor_Finish.png         navy paint re-balanced (upper body / legs / boots), see texgen.mjs
//   PrimeBody_MetallicSmoothness_Finish.png same R (metal); A = source smoothness x the region scale (material _Smoothness becomes 1.0)
// Usage: node gen-textures.mjs <unity-export.gltf> <sourceTexDir> <outDir> <params.json>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path'; import * as TG from './texgen.mjs';
const [,, gltf, srcDir, outDir, pj] = process.argv; const P = JSON.parse(fs.readFileSync(pj, 'utf8')).body;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(gltf);
const pr = doc.getRoot().listMeshes().find(m => m.getName() === 'output').listPrimitives()[0];
const pos = new Float32Array(pr.getAttribute('POSITION').getArray()), uv = new Float32Array(pr.getAttribute('TEXCOORD_0').getArray()); const idx = pr.getIndices().getArray();
const W = 2048; const pm = TG.posMap(pos, uv, idx, W); let cov = 0; for (const h of pm.has) if (h) cov++; console.log('position map', W, 'coverage', (cov / W / W).toFixed(3));
{ const f = path.join(srcDir, 'PrimeBody_BaseColor.png'); const { data, info } = await sharp(f).raw().toBuffer({ resolveWithObject: true });
  TG.colourise(data, info.width, info.channels, pm, W, P.gains);
  await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).png({ compressionLevel: 9 }).toFile(path.join(outDir, 'PrimeBody_BaseColor_Finish.png')); console.log('base', info.width, info.channels); }
{ const f = path.join(srcDir, 'PrimeBody_MetallicSmoothness.png'); const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const IW = info.width, sc = IW / W;
  for (let y = 0; y < IW; y++) for (let x = 0; x < IW; x++) { const i = (y * IW + x) * 4; const t = Math.min(W - 1, Math.floor(y / sc)) * W + Math.min(W - 1, Math.floor(x / sc));
    const s = TG.smoothScale(pm.map[t * 3], pm.map[t * 3 + 1], pm.has[t], P.smooth); data[i + 3] = Math.min(255, Math.round(data[i + 3] * s));
    const mf = TG.metalFloor(pm.map[t * 3], pm.map[t * 3 + 1], pm.has[t], P.metal); if (mf > 0) data[i] = Math.max(data[i], Math.round(mf * 255)); }
  await sharp(data, { raw: { width: IW, height: IW, channels: 4 } }).png({ compressionLevel: 9 }).toFile(path.join(outDir, 'PrimeBody_MetallicSmoothness_Finish.png')); console.log('ms', IW); }
