# Runtime gladiator GLBs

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
