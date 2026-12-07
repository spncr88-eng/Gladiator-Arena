# UI static assets

Optional icons, textures, and 2D overlays for HUD chrome.

- Keep game-specific packs under `public/ui/<collection-id>/` (e.g. `gladiator-arena/`).
- Prefer referencing these from props-only chrome under `src/app/ui/gameChrome/`.
- Do not put GLB / miniature pipeline assets here — those stay under `public/models/` and `assets/miniatures`.
