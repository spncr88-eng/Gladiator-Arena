# Complete First Arena perimeter

Fourteen curved wall bays, sixteen shared pillars, and two opposite limestone
gatehouses assembled from the approved First Arena Tripo kit. Gate centers are
at 0 and 180 degrees around the same 8.35-radius guide. Each fills one 22.5-degree
bay. Gate doors are static scenery; no movement, collision, or opening rules
are implied by these assets.

## Preserved design

- The approved three-bay Blender file, source GLBs, and runtime test remain intact.
- Reuses the approved wall and pillar meshes, including projecting stepped feet.
- Both gate-to-gate arcs repeat Spencer's approved symmetric sequence:
  **banner, laurel, lion, banner, lion, laurel, banner**.
- All fifteen previously approved runtime texture byte streams are identical.
- Gate artwork comes from `ancient stone door 3d model.glb`, already supplied
  by Spencer. Gate source hashes are recorded in `../first-arena/preparation.json`.
- The gate retains its front width:height proportions, fitted to one curved bay
  with masonry depth reduced to match the walls. Height is 2.45855 and ground
  contact 0.012. Its source atlas UVs are retained. No new generated artwork.
- Board dimensions, hex coordinates, tile art, terrain, miniatures, camera
  defaults, lighting, dice and gameplay are unchanged.

One pillar occupies each joint, including the four gate transitions. The wall
inner radius remains 7.99. Minimum radius of all detailed and distant meshes is
7.825741, leaving 0.022661 beyond the outermost tile corner; outermost architecture
is radius 8.388313. Foundations seat just below the sandy floor. See
`assembly.json` for all placements and `validation.json` for measured bounds.

## Runtime detail and packaging

`perimeter.glb` contains six shared detailed meshes and six shared distant
meshes. `perimeterPresentation.ts` pairs their nodes into Three.js LODs. Only
one detail level per placed component is drawn; both levels use the same maps.
Close views use the approved sculpture geometry; beyond 12 world units (scaled
with hex size), the distant mesh is selected with 12% hysteresis.

- Entire ring at distant detail: **780,018 triangles**.
- Entire ring at detailed level: **4,820,758 triangles**; normal close views mix
  near and far levels rather than drawing this full total.
- 46 placed components, shared geometry and materials, 18 textures.
- File size: **57,782,848 bytes**. It replaces loading the old perimeter/test in
  normal play. Historical assets are loaded only by comparison query modes.
- Approved texture derivatives are reused verbatim. New gate maps use 2K color
  and normal / 1K roughness-metalness, lossless WebP after resizing. Its original
  4K artwork remains in the editable Blender file.
- Meshopt geometry: 16-bit positions/UVs and 12-bit normals. Distant simplification
  targets 15% triangles with 0.002 relative error limit and locked borders.

All LODs and child meshes opt out of raycasting. The complete walls stay visible
when orbiting; the earlier automatic cutaway is not used on the approved kit.
This remains a substantial asset download; mobile/GPU performance is not certified.

## Verification and preview

- 80 tests pass, including LOD transforms, distance switching and non-interception
  of gameplay raycasts; production build passes. Lint: no errors, existing warnings.
- Both compressed and decoded glTF validate with zero errors/warnings (the
  compressed validator gives its usual informational Meshopt notice).
- Verified exact opposite gate placement, complete component counts, source-map
  preservation and tile clearance at both LODs.
- Actual 5178 preview inspected at gameplay distance and close-up for both gates,
  shared joints and pillar foundations. Initiative, activation, move to (0,0),
  adjacent attack, match reset and tabletop dice roll checked.
- `?cam=gate-east` and `?cam=gate-west`: close inspection of each gate.
- Existing `?cam=wall`, `?cam=wall-joint`, and `?cam=wall-overview` still work.
- `?walls=three-bay`: earlier approved three-bay test and procedural remainder.
- `?walls=sculpt-v1` and `?walls=original`: older comparisons.

`review/pattern-side-one.jpg`, `pattern-side-two.jpg`, and `pattern-detail.jpg`
show the latest matching decoration sequence, verified at both detail levels.
Other `review/` screenshots preserve the initial perimeter rollout. Its before/after default views share
the original camera; `overview.jpg` follows a very small orbit used while testing.
The optional gate presets do not alter the normal camera or any interaction props.

## Editable source / reproduction

Local deliverables: `outputs/arena-perimeter/complete-arena-perimeter.blend`, raw
and packaged GLBs, reports and screenshots. Earlier Blender sources are preserved.
The symmetric-pattern revision is saved separately under `outputs/arena-perimeter-pattern`.
From the `game` checkout, with the existing `tools/miniatures` dependencies:

```powershell
& '<Blender executable>' --background --python-exit-code 1 --python tools/arena/build_complete_perimeter.py
node tools/miniatures/pack_complete_perimeter.mjs ../outputs/arena-perimeter/perimeter-raw.glb public/models/arena/first-arena/three-bay.glb ../outputs/arena-perimeter/perimeter.glb ../outputs/arena-perimeter/packaging.json
```

The Blender script accepts `--source` and `--output` to reproduce from a moved
editable kit. Packaging keeps the approved cache asset read-only.
