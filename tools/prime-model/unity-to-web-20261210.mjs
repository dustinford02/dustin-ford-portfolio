// 2026-12-10 copy of tools/unity-to-web.mjs (materials pass through; no folder removal). Defaults: ratio 0.09, SIMPLIFY_ERR 0.0022, 1024 textures.
// Unity export (prime-unity.gltf, posed hero body) -> web glTF for the portfolio viewer. Build time only.
// - PrimeBody metallic/smoothness map (R = metal, A = smoothness, scaled by the material's _Smoothness) -> glTF
//   metal/rough (B = metal, G = roughness); all textures to 1024 WebP.
// - weld, simplify, quantize (KHR_mesh_quantization); no meshopt/Draco, nothing the browser has to decode.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsUnlit } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, quantize, reorder, join, flatten } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const [,, inp, outDir, ratio = '0.09', texSize = '1024'] = process.argv;
const TS = +texSize;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp); const root = doc.getRoot();
// 2026-12-10: materials pass through from the Unity export unchanged (base, metal/rough, emission and its strength come
// from the Unity material assets, see unity-scripts-20261210/PrimeFinish20261210.cs). Nothing is overridden here; a material
// is made unlit only if its Unity shader is unlit.
// 2026-12-11: the unlit and emissive-strength extensions are declared only when a material uses them (they were declared
// but unused in the 2026-12-10 bake).
let unlit = null;
// The second "ChestLens" node (source lens mesh, Unity default grey "Lit", 78 tris) is kept on purpose: it is drawn. It
// fills the ring between the finished lens disc and the bezel; without it the navy body shows through there (checked
// 2026-12-11 by a pixel diff of viewer renders at the hero yaw).
for (const m of root.listMaterials()) {
  const ex = m.getExtras();
  if (/Unlit/i.test(ex.shader || '')) m.setExtension('KHR_materials_unlit', (unlit ??= doc.createExtension(KHRMaterialsUnlit)).createUnlit());
  if (ex.shader === 'Prime/VisorGlow') console.warn('WARN: material', m.getName(), 'still uses Prime/VisorGlow (unlit rim shader); exported as plain PBR');
  m.setAlphaMode('OPAQUE');
  m.setExtras({ unityShader: ex.shader, unitySmoothness: ex.smoothness });
  console.log('material', m.getName(), ex.shader, 'base', m.getBaseColorFactor().map(v => +v.toFixed(4)).join(','), 'metal', m.getMetallicFactor(), 'rough', m.getRoughnessFactor(),
    'emissive', m.getEmissiveFactor().map(v => +v.toFixed(4)).join(','), 'strength', m.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1);
}
// Textures: resize, and repack metallic/smoothness.
for (const t of root.listTextures()) {
  const uri = t.getURI(); const usedAsMR = t.listParents().some((p) => p.propertyType === 'Material' && p.getMetallicRoughnessTexture() === t);
  let img = sharp(Buffer.from(t.getImage())).resize(TS, TS, { kernel: 'lanczos3' });
  if (usedAsMR) {
    const mat = t.listParents().find((p) => p.propertyType === 'Material'); const sm = mat.getExtras().unitySmoothness ?? 0.5;
    const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const out = Buffer.alloc(info.width * info.height * 3);
    for (let i = 0, j = 0; i < data.length; i += 4, j += 3) { const metal = data[i]; const smooth = (data[i + 3] / 255) * sm; out[j] = 255; out[j + 1] = Math.round((1 - smooth) * 255); out[j + 2] = metal; }
    img = sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } });
  }
  const isNormal = t.listParents().some((p) => p.propertyType === 'Material' && p.getNormalTexture() === t);
  // WebP quality: normal map 90; colour and metal/rough maps 84 unless WEBP_Q is set (fix round 2 trims them to keep the size label).
  const buf = await img.webp({ quality: isNormal ? 90 : +(process.env.WEBP_Q || 84), effort: 6 }).toBuffer();
  t.setImage(buf).setMimeType('image/webp').setURI(uri.replace(/^tex-(\d+)-(.*)\.(png|jpg|jpeg)$/i, (_, i, n) => `prime-${i}-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webp`));
}
doc.createExtension((await import('@gltf-transform/extensions')).EXTTextureWebP).setRequired(false);
await doc.transform(
  dedup({ propertyTypes: ['Accessor', 'Mesh', 'Texture'] }), flatten(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: +(process.env.SIMPLIFY_ERR || 0.0022), lockBorder: true }),
  quantize({ quantizeNormal: 8, quantizePosition: 14, quantizeTexcoord: 12, pattern: /^(POSITION|NORMAL|TEXCOORD_0)$/ }),
  reorder({ encoder: MeshoptEncoder, target: 'size' }),
  prune(),
);
root.listBuffers().forEach((b) => b.setURI('prime.bin'));
// Drop material extensions that no material uses (the Unity export declares emissive strength without using it).
for (const ext of root.listExtensionsUsed()) {
  if (!/^KHR_materials_/.test(ext.extensionName)) continue;
  if (!root.listMaterials().some((m) => m.getExtension(ext.extensionName))) { console.log('dropped unused extension', ext.extensionName); ext.dispose(); }
}
// Nothing is deleted: files are written over by name (prime.gltf, prime.bin, prime-N-*.webp); anything else already in the folder is reported.
fs.mkdirSync(outDir, { recursive: true }); const before = new Set(fs.readdirSync(outDir));
await io.write(path.join(outDir, 'prime.gltf'), doc);
const written = new Set(['prime.gltf', 'prime.bin', ...root.listTextures().map((t) => t.getURI())]);
for (const f of before) if (!written.has(f)) console.warn('WARN: not written by this bake, left in place:', f);
let tot = 0; for (const f of written) { const s = fs.statSync(path.join(outDir, f)).size; tot += s; console.log(f, s); } console.log('TOTAL', tot);
for (const me of root.listMeshes()) for (const p of me.listPrimitives()) console.log(me.getName(), p.getMaterial()?.getName(), 'verts', p.getAttribute('POSITION').getCount(), 'tris', (p.getIndices()?.getCount() ?? 0) / 3);
