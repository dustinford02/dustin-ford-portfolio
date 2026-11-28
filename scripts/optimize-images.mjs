// Build-time image optimisation (free, no Cloudflare Images quota needed).
// Writes responsive WebP variants next to the originals in dist/client/media/.
// Originals stay in place as the <img> fallback. Widths must match WIDTHS in src/components/Picture.jsx.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const WIDTHS = [640, 1280, 1920];
const dir = 'dist/client/media';
const files = (await fs.readdir(dir)).filter(f => /\.(jpe?g|png)$/i.test(f));
let before = 0, after = 0;
for (const f of files) {
  const src = path.join(dir, f);
  const base = f.replace(/\.[^.]+$/, '');
  before += (await fs.stat(src)).size;
  const meta = await sharp(src).metadata();
  for (const w of WIDTHS) {
    const out = path.join(dir, `${base}-${w}.webp`);
    await sharp(src).rotate().resize({width: Math.min(w, meta.width), withoutEnlargement: true}).webp({quality: 74, effort: 4}).toFile(out);
    if (w === 1280) after += (await fs.stat(out)).size;
  }
}
console.log(`Optimised ${files.length} images into WebP (${(before/1e6).toFixed(1)} MB originals → ${(after/1e6).toFixed(1)} MB at 1280w).`);
