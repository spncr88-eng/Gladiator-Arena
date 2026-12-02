# First Arena: three-bay approval test

**Preserved historical approval asset.** The completed default perimeter is now
documented in `../complete-perimeter/README.md`. Use `?walls=three-bay` to compare
this earlier test. The following records its original three-bay scope.

Uses Spencer's six Tripo exports from `source-models/First Arena`. The full-size
source GLBs remain unmodified and outside Git. Their names, hashes and working
triangle counts are in `preparation.json`. The source named **stone pedestal**
is the plain wall bay; **stone pillar** is the revised square pier.

Only three far-side bays are installed: laurel, lion, and banner, with four
shared stone pillars. The gate is inspected and preserved in the local Blender
kit, but is not yet placed in the game. Full-ring expansion remains pending
visual approval. No gameplay gate mechanics are introduced.

## Geometry and connections

- Board dimensions, axial coordinates, miniature scale/placement, tiles, terrain,
  lighting, gameplay and UI are unchanged.
- Layout guide radius 8.35, bay angle 22.5 degrees, lower inner stone radius 7.99.
- Wall height 1.26 and pier top at 1.374; wall ground contact at -0.006.
- Measure and remove the source bay's broad skew before cylindrical bending.
  Ease the inflated front plaster toward a flatter inset; retain its UVs.
- Wall end cuts sit under independent stone piers. Red is confined to the front
  recess, with broad bare limestone margins; no decorated wall is cut to make a
  pillar. The shared pier shaft projects forward of the wall's stone end face.
- Pillars have projecting stepped limestone foundations, echoing the capitals.
  The original feet are restored rather than flattened into the wall circle,
  with a 4% wider footprint eased into the unchanged shaft. Their undersides
  sit at Y=0.012, just below the sandy floor (minimum Y=0.0156), so the visible
  blocks rest on the ground. Original atlas UVs and all runtime texture bytes
  are preserved. The wall bays retain their continuous inner circle.
- The closest foundation vertex is radius 7.82574, leaving 0.02266 clearance
  beyond the maximum tile-corner radius. Capitals and upper shafts are unchanged.
- Lion, laurel and banner remain separate meshes with unchanged atlas artwork.
  They are mounted forward of the inset rather than embedded in the wall.
- This is a circular fit. Oval adaptation and gate transitions need their own
  fit review; do not simply repeat this curved mesh around an ellipse.

## Materials and runtime packaging

The editable Blender kit retains the original 4K images. Runtime wall color is
4K; other color and normal maps are 2K; packed roughness/metalness maps are 1K.
All use lossless WebP *after* resizing. No new artwork was generated. Limestone
and plaster are nonmetallic with a roughness floor of 189/255 (~0.74), retaining
rougher variation. Wall normal strength is reduced to 0.35 to temper the imported
large ripples. These are deliberate material changes, not a claim of identical
source roughness or full-resolution runtime textures.

Meshes share geometry/materials across repeated bays and piers. Meshopt uses
16-bit position/UV precision and 12-bit normals. Current test draws 1,054,193
triangles in ten meshes and transfers about 46 MB. This is a visual approval
asset; whole-perimeter use still needs LOD and device performance budgeting.
Estimated uncompressed texture storage is about 228 MiB before mipmaps.

## Validation and review

`validation.json` checks decoded world bounds, tile clearance, map sizes and
glTF validation. Both transport and decoded assets have zero errors/warnings;
transport has the validator's informational notice that it cannot inspect
Meshopt compression. Decoded validation covers the decompressed geometry.

65 tests pass; production build passes. In-game checks covered identical-camera
before/after, close-up, oblique joints, default board view, initiative, selection,
legal movement to (0, 0), and an adjacent attack. Test match reset afterward.

- `?cam=wall-overview`: all three bays.
- `?cam=wall`: frontal close-up.
- `?cam=wall-joint`: oblique view of the connections.
- Add `&walls=sculpt-v1` to inspect the previous three-bay sculpt.
- `?walls=original`: earlier procedural perimeter.

Local deliverables, source inspection renders, native Blender kit and actual
game captures are in the Codex workspace's `outputs/first-arena` folder.
The foundation revision and its before/after game captures are saved separately
in `outputs/first-arena-foundations`; the earlier Blender file remains intact.

## Reproduce

From the workspace parent of the `game` worktree, with existing locked
dependencies installed under `game/tools/miniatures`:

```powershell
node game/tools/miniatures/prepare_first_arena.mjs '<source-models/First Arena>' work/first-arena
& '<Blender executable>' --background --python-exit-code 1 --python game/tools/arena/build_first_arena.py
node game/tools/miniatures/pack_modular_wall.mjs outputs/first-arena-foundations/three-bay-raw.glb outputs/first-arena-foundations/runtime-textures.glb --matte-stone --arena-runtime
node game/tools/miniatures/repack_first_arena.mjs outputs/first-arena-foundations/three-bay-raw.glb outputs/first-arena-foundations/runtime-textures.glb outputs/first-arena-foundations/three-bay-final.glb
```

For fit iterations, rerun Blender and the final command with the existing texture
cache. Recheck the result before copying it to this directory as `three-bay.glb`.
