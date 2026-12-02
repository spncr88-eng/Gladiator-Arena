# Roman arena perimeter

The two geometry-only GLBs are assembled in the playable game by `ArenaPerimeter` and `RomanWallDetails`. They use meters at authored `hexSize=1`, Y up, origin at the board center. Runtime scales them with `ARENA_CONFIG.hexSize`.

- `circular-perimeter.glb`: preserved low foundation, 24 body blocks / 48 coping stones, height 0.34. Its inner radius clears the outermost actual tile corner by 0.16.
- `roman-wall-details.glb`: 16 recessed red plaster bays, stone mouldings / piers / capitals, 64 coping blocks, four cast bronze laurel medallions and two static draped banners. Maximum height 0.94. Reliefs project slightly inward of the foundation; tests verify at least 0.08 clearance from every tile corner. 24 meshes, 84,600 triangles.
- Upper details are grouped into eight sections (`*_S0` through `*_S7`). Only sections blocking a camera sightline to playable tile centers cut away at low viewpoints. The foundation remains visible. All decorative meshes have raycasting disabled.
- No skeletons, cloth simulation, character animations, colliders, or gameplay rules are included.

## Materials and source

Stone reuses the approved sandstone edge maps in `../tile-edges/`, with independent metric UVs. The six 512px maps under `materials/` are copies of the project's existing Blender red-plaster and bronze bakes, originally made during the Blender pipeline check. They are local procedural material bakes, not scans or newly generated paid assets. The banner reuses the red material with reduced normal strength; its folds, gold edging, wreath and fringe are modeled geometry. The approved ten stone-top artworks are unchanged.

Runtime assigns PBR materials, cloning texture state to preserve the hand-authored floor UV orientation. Fine bronze reliefs do not cast subpixel shadows; stone and cloth cast and receive shadows under the unchanged light rig.

Rebuild with Blender 5.2 LTS:

```text
blender --background --python-exit-code 1 --python tools/arena/build_circular_perimeter.py
blender --background --python-exit-code 1 --python tools/arena/build_roman_wall_details.py
```

Editable sources are saved separately under the workspace's `outputs/circular-perimeter/` and `outputs/roman-wall-details/`. The earlier perimeter study and Blender pipeline sources are preserved. Runtime assets, generators, and material maps are tracked here; Blender sources remain local.

Review the full game at `/`, the wall close-up at `/?cam=wall`, and the original seven-tile diagnostic at `/?stoneTest=1`. GLB validator's unused UV/tangent informational messages are expected because materials are bound by the runtime.
