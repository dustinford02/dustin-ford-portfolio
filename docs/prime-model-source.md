# Quest Prime web model: where it comes from

This is the provenance record for `public/media/robots/prime/` (QA P3-3). The model is a build-time export from a Unity project copy. The viewer (`src/robot-viewer.js`) shows it as exported. All look changes are made in Unity, not in viewer code.

## Source (Unity project copy, 2026-12-10)

- **Body:** Midnight Sentinel, `Assets/Prime/MasterV2/prime_master_v2_standing_frame3_rev3A.fbx`, sha256 `b1a872ae…ff643e1e`.
- **Shoulder plates:** C plates, v11 narrowing, `Assets/Prime/MasterV2/ShouldersC/PrimeShoulderPlates_C_v11c.fbx`, sha256 `8a9e1b17…af03101`.
- **Body check:** the Unity export log reports `BODY CHECK PASS` for this body and these plates.
- **Look finish:** the batch method `PrimePortfolio.PrimeFinish20261210.Run` makes new assets in `Assets/Prime/Finish20261210` and leaves the source assets unchanged:
  - Body base colour and metallic/smoothness maps, region by region: satin navy, darker legs and boots, and glossier helmet and chest.
    - `PrimeBody_BaseColor_Finish.png`, sha256 `67e66291…3afb92ab`.
    - `PrimeBody_MetallicSmoothness_Finish.png`, sha256 `e8690f49…ffc44a20`.
    - The normal map is unchanged: `PrimeBody_Normal.png`, sha256 `2fa9b8ff…f957e`.
  - **Shoulder plates:**
    - The upward-facing gold stripe faces are moved to a new chrome material (`PrimeShoulderPlate_Chrome`). The vertices are unchanged.
    - The navy plate is now satin.
  - **Forearm bars:** 1.35× wider and 1.05× longer, in a dark matte material with no emission.
  - **Visor band:** 0.84× the height, in a lit brass-white material with low emission.
  - **Chest lens disc:** 0.79× the diameter, in a lit material with low emission.
- **Hero reference:** `public/media/prime-three-quarter.png`, sha256 `ed4a684c8de627dd…`.

## Export and web bake

1. Unity batch export: `PrimePortfolio.PrimePortfolioRender.Run -portfolioWhat views,export`. It produces `prime-unity.gltf` (sha256 `2fe50742…8ee6e`) with full-resolution PNG textures.
2. `tools/unity-to-web-20261210.mjs` bakes the export for the web. Its settings are ratio 0.09, `SIMPLIFY_ERR=0.0022` and 1024 px textures. It:
   - passes the materials through from Unity unchanged;
   - repacks metallic/smoothness to glTF metal/rough;
   - converts the textures to WebP;
   - welds, simplifies (meshoptimizer), quantizes (`KHR_mesh_quantization`) and reorders the meshes.
3. The result needs no decoder, no WASM and no `blob:`. The browser loads plain same-origin `.gltf`, `.bin` and `.webp` files.

## Files (2026-12-10)

| File | Bytes | sha256 |
|---|---|---|
| prime.gltf | 23,593 | `e79cca72…9c54c` |
| prime.bin | 1,231,656 | `06a68b31…98f02` |
| prime-0-primebody-basecolor.webp | 165,954 | `e27e5338…7bd21` |
| prime-1-primebody-metallicsmoothness.webp | 108,888 | `861b5ecf…28416` |
| prime-2-primebody-normal.webp | 175,944 | `ae8e82b4…30578` |
| **Total** | **1,706,035** | |

The model files keep fixed names. `public/_headers` therefore makes `/media/robots/*` revalidate on every visit (`max-age=0, must-revalidate`), so a cached `.gltf` is never paired with a newer `.bin`.
