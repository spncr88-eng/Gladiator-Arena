# Runtime gladiator GLBs

## Named roster imports

Seven user-supplied Tripo GLBs were processed with the same `tools/miniatures/package_glb.mjs` pipeline as the originals. Untouched sources are local-only in `source-models/<name>.glb`. These are static tabletop sculpts, not rigged animation characters.

| Character | Runtime directory | Triangles | MB (decimal) |
| --- | --- | ---: | ---: |
| Varro | `sword-shield` (existing, unchanged) | 36,772 | 3.39 |
| Felix | `felix` | 37,822 | 3.53 |
| Talon | `talon` | 34,284 | 3.52 |
| Cassius | `cassius` | 38,224 | 3.01 |
| Titus | `titus` | 38,212 | 3.08 |
| Livia | `livia` | 33,332 | 3.25 |
| Brutus | `brutus` | 35,708 | 3.45 |
| Decimus | `decimus` | 37,364 | 2.95 |

`roster-manifest.json` records hashes, bounds, texture dimensions and provenance. Recheck using `node tools/miniatures/validate_roster.mjs`; rebuild the seven using `node tools/miniatures/package_roster.mjs` after restoring the local sources.

`GladiatorMesh` now resolves character names independently of team. Varro always uses the original sword/shield miniature. Unknown playtest names keep their original team fallback; the old axe model remains available. Assets load on demand.

The seven imports sit on their normalized underside so their sculpted pedestal rims remain visible. The original axe and sword/shield models retain their existing concave-base grounding heuristic and board offset.

Review all eight using `/miniatures.html` (same model/material/grounding component used in the game). Select any character and follow **View in the arena**, or use `/?cam=close&miniatureA=felix&miniatureB=varro`. These optional, allowlisted art overrides do not change gameplay names, weapons, stats, spawning or combat. The current gameplay roster still has two playtest characters; adding eight gameplay definitions is separate from this visual import.

Browser-ready miniatures consumed by `GladiatorMesh` via `useGLTF`.

### Targets

- 30k–50k triangles
- ≤ 2K textures (WebP preferred)
- Prefer under ~10 MB per hero

### Layout

```
public/models/gladiators/<slug>/hero.glb
```

Example: `public/models/gladiators/axe/hero.glb`

### Shipped

| File | Triangles | Size | Source (local only) |
| --- | ---: | ---: | --- |
| `gladiators/axe/hero.glb` | 38,850 | 3.2 MB | `source-models/gladiator_axe.glb` |
| `gladiators/sword-shield/hero.glb` | 36,772 | 3.2 MB | `source-models/gladiator_sword_shield.glb` |

Scale contract: glTF meters, +Y up, +Z forward, feet at Y=0, standing height = 1. That matches the current pawn height on a `hexSize` of 1. Each hero includes its own sculpted base (red for axe, blue for sword-shield). Textures are 2048 WebP (`EXT_texture_webp`).

Local asset agent commits **only** these optimized files (plus README). Cloud agents `git pull` and load them — no chat upload.

The component lab also includes the seven optimized roster models from work/gladiator-models. Gladiators offers card artwork, card backs, and orbitable 3D miniatures. Varro retains sword-shield/hero.glb. See roster-manifest.json for source hashes, bounds, and optimization details. Assets load on demand when the miniature tab is selected.
