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

Local asset agent commits **only** these optimized files (plus README). Cloud agents `git pull` and load them — no chat upload.
