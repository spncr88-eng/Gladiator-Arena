# Wood Defense Die — Black Walnut v1.1

Approved and locked by Spencer on December 11, 2026: “ok this is the version of wood dice I want to go with. Lock them in and approve of them and ship them”. This is the second-from-left finish from the six-die study: darker, desaturated walnut body with the original round buckler, iron ring, and bright bronze center.

The current Master Design Lab entry is **Component library → Dice → Wood Defense Die — Approved**. Its standalone GLB embeds the approved finish; no custom runtime shader is required. The previous recessed v1.0 and earlier procedural wood die remain intact. Daily play still uses its existing die.

- File: `wood-defense-die.glb` (307,807,880 bytes)
- SHA-256: `dae98c8ec5c630f542c576c82efea6017f99ca424559bca02d13ae7375e5dc69`
- Restore source: `C:/GameDevelopment/Asset-Studio/publish-preview/shield-d8/outputs/gladiator-arena-shield-d8-black-walnut-v1.1.glb`
- Previous approved release: `../wood-defense-recessed/manifest.json`
- Four Block / four Blank outcomes, shield faces 0, 2, 5, 7; geometry, UVs, mounts, normals, buckler material and shield textures are unchanged.

The 308 MB high-detail model stays local and gitignored under project policy. Code, approval records, recipe, validation and previews are committed. Restore the model from the source above after a fresh clone and verify its hash. Do not substitute the v1.0 reddish body for this approved walnut finish.

Reproduce the portable color bake with Blender's bundled Python: `tools/master-lab/wood-defense-walnut/release-walnut.py C:/GameDevelopment/Asset-Studio/publish-preview/shield-d8`. It requires the preserved v1.0 GLB at `outputs/gladiator-arena-shield-d8-recessed.glb`. The companion decoder uses Windows System.Drawing. The body color transform operates in linear RGB; the lossless PNG rounds to the nearest 8-bit sRGB value. `validation.json` verifies all original binary bytes, material definitions and geometry are preserved, with only the body base-color image redirected to the bake.
