# Quest Prime web model: build tools

These files rebuild `public/media/robots/prime/` from the Unity project. They are build-time only; the site does not import them.
See `docs/prime-model-source.md` for the source assets, hashes and the file table.

| File | Role |
|---|---|
| `finish-params.json` | Body finish values per region (base-colour gains, smoothness scale, metal floor), matched to the hero still under the viewer's ACES 1.2 studio. |
| `texgen.mjs`, `gen-textures.mjs` | Write `PrimeBody_BaseColor_Finish.png` and `PrimeBody_MetallicSmoothness_Finish.png` into `Assets/Prime/Finish20261210` of the Unity project copy. |
| `chrome-tris.mjs` | Lists the upward-facing gold stripe triangles that become chrome (`Assets/Prime/Finish20261210/chrome-tris.txt`). |
| `PrimeFinish20261210.cs` | Unity editor batch method: makes the finish materials and meshes (new assets only; source assets unchanged). |
| `PrimeWebExport.cs` | Unity editor glTF export of the posed hero body. |
| `unity-to-web-20261210.mjs` | Bakes the Unity export for the web (weld, simplify, quantize, WebP). |

## Steps
1. `npm ci` in this folder (Node 24; `package-lock.json` pins the versions).
2. `node gen-textures.mjs <unity-export.gltf> <Unity>/Assets/Prime/MasterV2/textures <Unity>/Assets/Prime/Finish20261210 finish-params.json`
3. In Unity 6000.6.7f1 batch mode (VR loader blocked): `PrimePortfolio.PrimeFinish20261210.Run`, then the render/export run that calls `PrimeWebExport`.
4. `WEBP_Q=83 SIMPLIFY_ERR=0.0022 node unity-to-web-20261210.mjs <unity-export.gltf> <outDir> 0.09 1024` (`WEBP_Q` sets the colour and metal/rough WebP quality; default 84, used 83 since fix round 2 to keep the page under its 1.9 MB label).
5. Rename the two `*-finish.webp` outputs to `prime-0-primebody-basecolor.webp` and `prime-1-primebody-metallicsmoothness.webp`, fix the two URIs in `prime.gltf`, and copy the folder to `public/media/robots/prime/`.
