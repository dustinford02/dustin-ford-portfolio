# Quest Prime web model: where it comes from

This is the provenance record for `public/media/robots/prime/` (QA P3-3). The model is a build-time export from a Unity project copy. The viewer (`src/robot-viewer.js`) shows it as exported. All look changes are made in Unity, not in viewer code.

## Source (Unity project copy, 2026-12-10; look pass 2 on 2026-12-11)

- **Body:** Midnight Sentinel, `Assets/Prime/MasterV2/prime_master_v2_standing_frame3_rev3A.fbx`, sha256 `b1a872ae…ff643e1e`.
- **Shoulder plates:** C plates, v11 narrowing, `Assets/Prime/MasterV2/ShouldersC/PrimeShoulderPlates_C_v11c.fbx`, sha256 `8a9e1b17…af03101`.
- **Body check:** the Unity export log reports `BODY CHECK PASS` for this body and these plates.
- **Look finish:** the batch method `PrimePortfolio.PrimeFinish20261210.Run` makes new assets in `Assets/Prime/Finish20261210` and leaves the source assets unchanged:
  - Body base colour and metallic/smoothness maps, region by region: satin navy, darker legs and boots, and glossier helmet and chest.
    - `PrimeBody_BaseColor_Finish.png`, sha256 `92858f61…ac16b7` (pass 2).
    - `PrimeBody_MetallicSmoothness_Finish.png`, sha256 `de605e07…d1cc676` (pass 2).
    - The normal map is unchanged: `PrimeBody_Normal.png`, sha256 `2fa9b8ff…f957e`.
  - **Shoulder plates:**
    - The upward-facing gold stripe faces are moved to a new chrome material (`PrimeShoulderPlate_Chrome`). The vertices are unchanged. Chrome smoothness is 0.65 (pass 1 was 0.8).
    - The navy plate is now satin.
  - **Forearm bars:** 1.15× wider (pass 1 was 1.35×) and 1.05× longer, in a dark matte material with no emission.
  - **Visor band:** 0.84× the height, in a lit brass-white material with low emission.
  - **Chest lens disc:** 0.79× the diameter, in a lit material with low emission.
- **Pass 2 inputs:** body region values in `tools/finish-20261210/finish-params.json`: boots darker, upper-body smoothness 1.0, legs 0.8.
- **Hero reference:** `public/media/prime-three-quarter.png`, sha256 `ed4a684c8de627dd…`.

## Export and web bake

1. Unity batch export: `PrimePortfolio.PrimePortfolioRender.Run -portfolioWhat views,export`. It produces `prime-unity.gltf` (sha256 `ca14ec34…b6474a`) with full-resolution PNG textures.
2. `tools/unity-to-web-20261210.mjs` bakes the export for the web. Its settings are ratio 0.09, `SIMPLIFY_ERR=0.0022` and 1024 px textures. It:
   - passes the materials through from Unity unchanged;
   - repacks metallic/smoothness to glTF metal/rough;
   - converts the textures to WebP;
   - welds, simplifies (meshoptimizer), quantizes (`KHR_mesh_quantization`) and reorders the meshes.
3. The result needs no decoder, no WASM and no `blob:`. The browser loads plain same-origin `.gltf`, `.bin` and `.webp` files.

## Files (2026-12-11, look pass 2)

| File | Bytes | sha256 |
|---|---|---|
| prime.gltf | 23,595 | `4260c09e…7b2e40` |
| prime.bin | 1,231,368 | `94300eef…2a080e` |
| prime-0-primebody-basecolor.webp | 167,018 | `3a3c2fe4…447d5a` |
| prime-1-primebody-metallicsmoothness.webp | 113,130 | `16aef48a…651547` |
| prime-2-primebody-normal.webp | 175,944 | `ae8e82b4…30578` |
| **Total** | **1,711,055** | |

The model files keep fixed names. `public/_headers` therefore makes `/media/robots/*` revalidate on every visit (`max-age=0, must-revalidate`), so a cached `.gltf` is never paired with a newer `.bin`.
