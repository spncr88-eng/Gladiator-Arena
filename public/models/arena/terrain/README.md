# Sandy arena border

Decorative compacted sand fills the space between the stepped hex outline and the circular wall. It does not cover the interior hex seams or alter the board, movement rules, tile artwork, miniatures, or light rig. All terrain meshes disable raycasting.

The Blender generator cancels shared edges of the existing radius-four cell layout to find the 54 outer edges. A shallow surface tucks beneath the outside tile edges and under the wall footing. Surface relief is 0.016–0.033 units, below the 0.08 tile tops. 380 small sandstone fragments are merged into a second mesh. The complete asset contains 39,856 triangles and two meshes, with world-scale UVs and subtle vertex shading. Runtime scales with `ARENA_CONFIG.hexSize`.

## Material provenance

- Material: [Sandy Gravel 02](https://polyhaven.com/a/sandy_gravel_02)
- Artist: Dario Barresi, via Poly Haven
- License: [CC0-1.0](https://polyhaven.com/license), usable and redistributable in commercial projects
- Downloaded: 2026-12-01, official 1K JPG maps; original bytes retained
- Diffuse MD5: `e8f0496f1e0e923514470171de033bf9`
- OpenGL normal MD5: `a0174cc069d02b825b546d8547b4a49a`
- Packed AO/roughness/metal MD5: `1fef9778c9be98b81bb30a69437ec1da`
- Displacement MD5: `fd62d54065e010038a9c47864c314cca`

Diffuse, normal and packed ARM maps load at runtime. The displacement map is used only during Blender modeling. UVs repeat at the material's published 2.5m width; normal strength is restrained and the surface remains matte. The small modeled fragments reuse the existing sandstone edge maps. No paid assets or generation credits were used.

Rebuild from the game repository:

```text
blender --background --python-exit-code 1 --python tools/arena/build_terrain_border.py
```

The editable native source is saved to the parent workspace's `outputs/arena-terrain/arena-terrain.blend`. Geometry and vertex colors export to `terrain-border.glb`; runtime materials are assigned by `ArenaTerrain.tsx`. Existing Blender files and approved assets are preserved.
