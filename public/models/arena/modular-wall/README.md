# Three-section modular wall approval test

Three panels and four pillars replace only the far-side test arc. One pillar is
shared at each joint. The rest of the perimeter remains the previous design.

Source: Spencer's `ancient stone wall 3d model.glb` (Tripo, 4,792,908 triangles).
The 150 MB source is preserved outside Git. The original 4096px color, normal,
and packed roughness/metalness artwork is retained. No new generated textures,
paid requests, or replacement artwork were used.

## Connection contract

- Canonical Blender axes: X along the panel, Z up, front toward negative Y.
- Panel sockets: X = -0.365 and +0.365, Y = Z = 0 in source units.
- Shared pillars sit on the sockets, oriented to the local curve normal.
- The original end pillars are cut off the panel. Concealed wall tongues extend
  beneath the pillar trim; these extensions and cut caps are not visible art.
- The left pillar is reusable at shared joints; the original right pillar is
  retained as the exposed terminal piece for this open-ended study.
- Circular test: radius 8.35, three 22.5-degree bays, centered at Blender 135
  degrees (game far-left quadrant). Uniform scale 4.49183196; height about 1.37.
- The source curve is neutralized before applying the target curve. Existing
  atlas coordinates stay attached to the sculpt. Neither the lion relief nor
  the visible stone is reprojected or retextured.
- The revised lower stone course follows a shared inner radius of 7.990.
  Remaining panel bow is measured and removed before cylindrical bending;
  pillar feet are contained behind the circular lip. Original coping faces
  close the horizontal ledge, retaining their existing UV islands and artwork.
  Ground contact is Y=-0.006, with subtle stone chips retained at the front.
- Oval study: ellipse semi-axes 10.5 and 8.35, three equal-arc-length panels.
  The same sockets and pillars follow varying local normals. This is an offline
  fit study only; it predates the circular plinth refinement and does not
  change the game's board or hex coordinates.

This is not a fully approved perimeter kit. Full oval closure, gates, variation,
transition pieces, and whole-arena LOD/performance budgets remain later work.

## Runtime

`ModularWallTest.tsx` loads the original PBR materials and disables decorative
raycasts. The new wall stays visible for review. Only the old wall/foundation
triangles in the test arc are trimmed, on cloned geometry; their source assets
remain unchanged. `?walls=original` restores the complete previous perimeter.
`?cam=wall` opens the existing close-up camera; `?cam=wall-overview` shows all
three bays from a fixed overhead review angle. Lighting, gameplay, floor,
miniatures, scale, placement, and UI are unchanged.

## Reproduce

Install the existing locked dependencies in `tools/miniatures`, then run from
the workspace parent of this `game` worktree:

```powershell
node game/tools/miniatures/prepare_wall.mjs <source.glb> work/wall-prepared.glb
& '<Blender executable>' --background --python game/tools/arena/build_modular_wall.py
& '<Blender executable>' --background --python game/tools/arena/refine_wall_circle.py
node game/tools/miniatures/pack_modular_wall.mjs outputs/wall-clean-circle/three-section-circle-raw.glb outputs/wall-clean-circle/three-section-clean-circle.glb
```

The Blender builder saves local `.blend` files and circular/oval studies under
`outputs/modular-wall`. `--reuse-modules --no-renders` reuses the saved separation
for a faster fit iteration. Packaging preserves every decoded texture pixel;
it only losslessly compresses the normal map and repairs zero tangents on
concealed cut faces. Copy the verified packed GLB to the runtime destination.

The refinement saves an editable Blender scene, circle-fit report, and GLB
under `outputs/wall-clean-circle`. Before/after screenshots use the same
`wall-overview` camera; close-up and default gameplay captures are saved there
as well. Original source and the previous modular test remain preserved.

This is a high-detail approval test. Whole-perimeter replication still needs
a separate LOD and performance pass; do not multiply this asset around the
entire arena without review.
