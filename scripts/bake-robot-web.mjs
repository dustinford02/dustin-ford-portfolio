// Rebuild the Robot Bay glTF from a source GLB.
//
// The files in public/media/robots/prime and public/media/robots/nova are already simplified and
// quantized (KHR_mesh_quantization only). This command repeats that bake. It does not run from
// the site build. No meshopt, Draco, or other WebAssembly decoder: the site CSP is script-src 'self'.
//
// NOVA in d324afa went from 163,513 triangles to 73,579. Prime's current web file is the Unity
// export at 7d9ec40 (hero pose, six LightBar forearm bars, visor band, chest lens), 1024 px WebP.
//
// Usage:
//   node scripts/bake-robot-web.mjs prime source.glb public/media/robots/prime
//   node scripts/bake-robot-web.mjs nova source.glb public/media/robots/nova
//
// The same steps with the CLI, from the repo root:
//   npx --yes @gltf-transform/cli@4.1.1 optimize SOURCE.glb OUT.glb --compress false --texture-size 1024
//   npx --yes @gltf-transform/cli@4.1.1 simplify OUT.glb OUT.glb --ratio 0.45 --error 0.001
//   npx --yes @gltf-transform/cli@4.1.1 quantize OUT.glb OUT.glb
//   npx --yes @gltf-transform/cli@4.1.1 webp OUT.glb OUT_DIR/ --quality 90
//
// optimize without compress drops meshopt. simplify then quantize keep the mesh on UNSIGNED_SHORT
// and normalized integers. Textures stay 1024 WebP so the page does not grow a decoder.

import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import path from 'node:path';

const [, , robot, source, outDir] = process.argv;
if (!robot || !source || !outDir) {
  console.error('usage: node scripts/bake-robot-web.mjs <prime|nova> <source.glb> <out-dir>');
  process.exit(1);
}

const cli = path.resolve('node_modules/.bin/gltf-transform');
const npxArgs = ['--yes', '@gltf-transform/cli@4.1.1'];
const tmp = path.join(outDir, `.bake-${robot}.glb`);
mkdirSync(outDir, {recursive: true});

function run(args) {
  const local = spawnSync(cli, args, {stdio: 'inherit'});
  if (local.status === 0) return;
  const viaNpx = spawnSync('npx', [...npxArgs, ...args], {stdio: 'inherit'});
  if (viaNpx.status !== 0) process.exit(viaNpx.status || 1);
}

run(['optimize', source, tmp, '--compress', 'false', '--texture-size', '1024']);
run(['simplify', tmp, tmp, '--ratio', '0.45', '--error', '0.001']);
run(['quantize', tmp, tmp]);
run(['webp', tmp, outDir, '--quality', '90']);
console.log(`baked ${robot} into ${outDir}`);
