// Picks the gold-stripe triangles of each shoulder plate that face up (posed face normal y > NY) from the Unity export
// (same pose as the renders, triangle order = Unity submesh order) and writes their submesh-1 triangle ordinals as JSON
// for the Unity finish script, which moves them into a third (chrome) submesh. Vertices are not touched.
import fs from 'node:fs';
const [,, gltfPath, out, nyArg] = process.argv; const NY = +nyArg; const g = JSON.parse(fs.readFileSync(gltfPath, 'utf8'));
const bin = fs.readFileSync(gltfPath.replace(/[^/\\]+$/, '') + g.buffers[0].uri);
const acc = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type] * a.count;
  return a.componentType === 5126 ? new Float32Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0), n) : new Uint32Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0), n); };
const res = {};
for (const m of g.meshes.filter(m => m.name.startsWith('ShoulderPlates_C_'))) {
  const P = acc(m.primitives[0].attributes.POSITION); const gp = m.primitives.find(p => g.materials[p.material].name === 'PrimeShoulderPlate_Gold');
  const gi = m.primitives.indexOf(gp); const I = acc(gp.indices); const sel = []; let aS = 0, aT = 0;
  for (let t = 0; t < I.length / 3; t++) { const [a, b, c] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]; const e1 = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), e2 = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1e-12; aT += l; if (n[1] / l > NY) { sel.push(t); aS += l; } }
  res[m.name] = { goldSubmesh: gi, goldTris: I.length / 3, chromeTris: sel }; console.log(m.name, 'gold submesh', gi, 'tris', I.length / 3, 'chrome', sel.length, 'area share', (aS / aT).toFixed(3)); }
fs.writeFileSync(out, JSON.stringify({ ny: NY, source: gltfPath, plates: res }));
