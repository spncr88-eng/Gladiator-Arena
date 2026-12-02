# One-section wall quality benchmark

Status: design references prepared on 2026-12-01; no Tripo model generated or imported yet. These images are concept references, not screenshots of the game or finished GLB assets. The existing perimeter and all gameplay remain unchanged.

Spencer requests wall fidelity comparable to the sculpted gladiator miniatures, with one exceptional section approved before any perimeter-wide replacement. The current wall's uniform stone response, shallow profiles, and simple ornament are insufficient for that target.

## Design and ownership

The reference combines individually worn cream limestone blocks, substantial plinth and cornice profiles, egg-and-dart trim, deeply recessed burgundy plaster, fluted pilasters with acanthus capitals, and a raised antique-bronze lion-and-laurel plaque. The lion is a proposed new decorative motif; the original concept's limestone/red/bronze material family and laurel decoration remain the direction.

| Component | Production approach |
| --- | --- |
| Wall body, joints, panel recess, modular ends | Codex in Blender: precise geometry, scale and curvature |
| Plinth, coping, cornice and pilaster shafts | Codex in Blender: modeled profiles and controlled edge wear |
| Lion mask, overlapping laurel leaves, ornate acanthus capitals | Strong candidates for Tripo sculptural source geometry, followed by Blender cleanup |
| Limestone and plaster microdetail | High-quality PBR materials and normal/roughness maps, independently scaled UVs; avoid projecting the tile artwork onto walls |
| Final materials, UV repairs, mesh reduction, baking and GLB export | Codex |
| Loading and lighting the asset in the actual game | Codex; preserve existing gameplay contracts |

First trial: generate the **complete section** once to test the same concept-to-3D approach used for the miniatures. If the overall geometry is good but the central ornament is soft, use the isolated relief reference separately. If architectural planes distort, rebuild those precise pieces in Blender while retaining usable generated sculpture. Do not generate multiple perimeter sections or duplicate the result around the board yet.

## Reference files

- `references/wall-section-tripo-reference.png`: primary single-object image for one full wall module.
- `references/bronze-relief-tripo-reference.png`: optional separate sculptural plaque, not another view of the full wall. Do not combine both files as multi-view inputs.

Both were created with the built-in image generation tool. The complete module uses the approved original arena image as an art-direction reference; the plaque uses the new module as its identity reference. No Tripo/fal credits were spent. Originals are also preserved in the workspace outputs directory.

## Tripo trial settings

1. Open Tripo Studio's Image to 3D path and upload only the complete-section PNG.
2. Select **Best Quality / HD Model / H Series**. Prefer the highest-detail option available in the current plan; H3.1 exposes an Ultra option. Inspect the displayed credit cost before running the one trial.
3. Choose **Triangle** topology and **4K textures** if available; 2K is an acceptable initial trial. These are source-asset settings, not the final game's performance budget.
4. Keep texturing/PBR output enabled where offered. Do not run rigging, animation, aggressive simplification, or a batch of variants.
5. Export a textured **GLB**, preserving the dense source and any separately supplied texture files. Save it as `wall-section-tripo-source.glb` in the workspace's `outputs/wall-quality-benchmark/` directory. A downloaded ZIP can be handed to Codex intact.

Tripo's documented Image to 3D path uses the image without a text prompt. These two references depict different objects and must not be uploaded as front/back views of one object.

Official guidance checked 2026-12-01:

- https://www.tripo3d.ai/product-doc/model-generation/image-to-3d
- https://www.tripo3d.ai/help/features/how-to-get-better-image-to-3d-results
- https://www.tripo3d.ai/product-doc/getting-started/quick-start

## Codex integration and acceptance

Inspect the returned mesh, material maps and UVs first. Preserve an untouched source; make an editable Blender working copy. Fit one existing wall bay outside the playable tile footprint without changing board dimensions, coordinates, miniature assets or light direction. A fixed, always-visible sample is acceptable: automatic cutaway behavior is not a quality requirement for this benchmark.

Evaluate actual geometry in neutral/clay shading as well as textured rendering: the plaque, capitals and trim should retain volume without painted highlights. Inspect lighting baked into generated base color and correct it before judging the material under the game's light rig. Separate limestone, plaster and bronze responses where possible, use real roughness/metalness/normal detail, and keep the stone matte. Bake high-frequency sculpted details into normal maps while retaining the silhouette and substantial relief in geometry.

Compare the single section beside the miniatures at identical gameplay and close-up cameras. Verify tile picking, miniature placement and grounding; run tests/build for runtime changes. Publish the one-section implementation for Spencer's approval before considering repetition, gates or additional architectural modules.
