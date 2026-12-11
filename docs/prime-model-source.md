# Quest Prime web model: where it comes from

This is the provenance record for `public/media/robots/prime/` (QA P3-3). The model is a build-time export from a Unity project copy. The viewer (`src/robot-viewer.js`) shows it as exported, under the studio accepted on 2026-12-03 (ACES tone mapping, exposure 1.2). All look changes are made in Unity, not in viewer code. The build tools are in `tools/prime-model/` (see its README).

## Source (Unity project copy, 2026-12-10; fix round 1 on 2026-12-11)

- **Body:** the rev3A body, `Assets/Prime/MasterV2/prime_master_v2_standing_frame3_rev3A.fbx`, sha256 `b1a872ae…ff643e1e`. This is the build's own Prime body (an FBX in the Unity project), not a Meshy GLB; the hash is this file's. The Unity project's body check calls it "Midnight Sentinel" (with C shoulders), its name in the Quest app.
- **Shoulder plates:** C plates, v11 narrowing, `Assets/Prime/MasterV2/ShouldersC/PrimeShoulderPlates_C_v11c.fbx`, sha256 `8a9e1b17…af03101`.
- **Body check:** the Unity export log reports `BODY CHECK PASS` for this body and these plates.
- **Look finish:** the batch method `PrimePortfolio.PrimeFinish20261210.Run` makes new assets in `Assets/Prime/Finish20261210` and leaves the source assets unchanged:
  - Body base colour and metallic/smoothness maps, region by region (`tools/prime-model/finish-params.json`): satin navy, a lighter helmet dome and chest, darker legs and boots.
    - `PrimeBody_BaseColor_Finish.png`, sha256 `179fb5c1…36d9a445` (fix round 1).
    - `PrimeBody_MetallicSmoothness_Finish.png`, sha256 `de605e07…d1cc676`.
    - The normal map is unchanged: `PrimeBody_Normal.png`, sha256 `2fa9b8ff…f957e`.
  - **Shoulder plates:**
    - The upward-facing gold stripe faces are moved to a new chrome material (`PrimeShoulderPlate_Chrome`). The vertices are unchanged. Chrome smoothness is 0.45 (pass 2 was 0.65, pass 1 0.8).
    - The navy plate is now satin. The gold stays gold, slightly brighter (`PrimeShoulderPlate_Gold_Finish`).
  - **Forearm bars:** 1.15× wider (pass 1 was 1.35×) and 1.05× longer, in a navy-black matte material with no emission.
  - **Visor band:** 0.84× the height, in a lit brass-white material with low emission (matched under ACES 1.2).
  - **Chest lens disc:** 0.79× the diameter, in a lit material with low emission (matched under ACES 1.2).
- **Hero reference:** `public/media/prime-three-quarter.png`, sha256 `ed4a684c8de627dd…`.

## Export and web bake

1. Unity batch export: `PrimePortfolio.PrimePortfolioRender.Run -portfolioWhat views,export`. It produces `prime-unity.gltf` (sha256 `c07bff36…e1dfc769`) with full-resolution PNG textures.
2. `tools/prime-model/unity-to-web-20261210.mjs` bakes the export for the web. Its settings are ratio 0.09, `SIMPLIFY_ERR=0.0022` and 1024 px textures. It:
   - passes the materials through from Unity unchanged, and declares a material extension only if a material uses it (fix round 2);
   - repacks metallic/smoothness to glTF metal/rough;
   - converts the textures to WebP;
   - welds, simplifies (meshoptimizer), quantizes (`KHR_mesh_quantization`) and reorders the meshes.
3. The result needs no decoder, no WASM and no `blob:`. The browser loads plain same-origin `.gltf`, `.bin` and `.webp` files.

## Files (2026-12-11, fix round 2)

Fix round 2 changed only `prime.gltf`: it no longer declares the unused `KHR_materials_emissive_strength` and `KHR_materials_unlit` extensions. The re-bake of the same Unity export gives the same `.bin` and textures byte for byte. The second `ChestLens` node (78 tris, grey) stays: it is drawn, and fills the ring between the lens disc and the bezel.

| File | Bytes | sha256 |
|---|---|---|
| prime.gltf | 23,518 | `435df4e2…a1701e` |
| prime.bin | 1,231,368 | `94300eef…2a080e` |
| prime-0-primebody-basecolor.webp | 202,708 | `b334d2d1…d23424` |
| prime-1-primebody-metallicsmoothness.webp | 113,130 | `16aef48a…651547` |
| prime-2-primebody-normal.webp | 175,944 | `ae8e82b4…30578` |
| **Total** | **1,746,668** | |

The model files keep fixed names. `public/_headers` therefore makes `/media/*` revalidate on every visit (`no-cache, must-revalidate`, from PR #5), so a cached `.gltf` is never paired with a newer `.bin`.

The page's size label for the first tap is 1.9 MB: the viewer chunk gzipped (146,808 B) plus these files (1.89 MB with the glTF raw, 1.87 MB if the edge gzips it), rounded up.
