# Experimental Tripo floating tray

Opt in at /floating-tray-preview.html?tray=tripo for comparison or /?tray=tripo for the game.
The original procedural tray is still the default. No gameplay collider is generated from this asset.

Source: user-supplied 2216934e-c667-4f0c-b6b4-5b1f9267ccaf.glb (Tripo).
Source SHA-256 and measured correction details are in inspection.json. The source download was not modified.

- Removed a 15.096 degree floor tilt using a least-squares fit to 15,737 central floor samples.
- Flattened small rolling-surface ripples to local Y = 0.08.
- Fitted the outer body to width 4.4, depth 3.2, lip Y = 0.50; matched floor and wall heights separately.
- Widened the generated inward wall taper to the original 1.98 by 1.38 half-clearance. Generated decorative relief and minor asymmetry remain visual details.
- Reduced 4,865,940 triangles to 60,000, retaining UVs and the three embedded material textures. Runtime asset is about 9.1 MB.
- Baked blue/cyan trim is recolored by per-instance team uniforms; the existing procedural rims and dynamic lights remain active.

The GLB is only a visual shell inside the existing body group. Floating transforms, drag picking, dice behavior and the floatingTrayInterior contract stay in their existing implementations. The original body is the loading/error fallback.

This is a local experiment, not an approved replacement. Preview sample dice are static, as in the original preview; use the opt-in game URL for live interaction.
