import React from 'react';

// Responsive WebP generated at build time by scripts/optimize-images.mjs; the original file is the fallback.
const WIDTHS = [640, 1280, 1920];
export function Picture({src, sizes='100vw', className, ...img}){
  const base = src.replace(/\.[^.]+$/, '');
  return <picture>
    <source type="image/webp" srcSet={WIDTHS.map(w => `${base}-${w}.webp ${w}w`).join(', ')} sizes={sizes}/>
    <img src={src} className={className} {...img}/>
  </picture>;
}
