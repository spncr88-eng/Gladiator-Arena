# Card rendering conventions

Approved standard: **physical 3D cards with high-fidelity digital artwork**. Scope includes every category, both faces, hands, boards, decks, flipped/carried cards, previews, Master Design Lab and future content. No category allowlist or opt-in is required.

## Implementation

Use `src/app/scene/cardRendering/cardRendering.tsx`: `CardVisual` supplies independent front/back planes and a lit beveled body. `DigitalCardMaterial` supports existing physical geometry. `configureCardTexture` applies the proven Padded Vest sampler settings. Keep physical dimensions, thickness, transforms, interaction and layout unchanged. Artwork remains white unlit MeshBasicMaterial, sRGB, toneMapped=false, fog=false, FrontSide, depth-tested and alpha-clipped. The body alone responds to lights/reflections/shadows. Never compensate with brightness, glow, bloom or saturation.

`cardArtwork.ts` preserves original standalone PNGs and provides shared native-resolution atlas extraction/approved gladiator badge compositing for 2D and 3D. Use static textures by default; dynamic surfaces call `updateCardArtwork` only on content changes. Caches own textures; consumers must not dispose them. Source pixel size and physical aspect are independent. Low-resolution legacy tactics remain limited by their original source; do not invent replacement artwork.

## Front/back and privacy

Never use a front as a fallback back. Withhold unauthorized front maps before mounting and pass `frontAllowed=false` where applicable. Visibility changes recreate the mapped/unmapped material to prevent stale shader textures. Keep independent single-sided planes separated by physical thickness. Preserve existing multiplayer ownership, reveal and inspection guards; renderer masking is an additional safeguard, not an authorization system. Never add a hidden front to an opponent's hand just to make a flip look complete.

## Shared Studio workflow

Asset Studio at `C:/GameDevelopment/Asset-Studio` owns editable documents, masters and its single CardView renderer. Its project-owned contract is `gladiator-arena.card-front/2`, rendering profile `gladiator-arena.digital-card-face/1`. Digital fronts render at least 1070 × 1470 at unchanged trim; print exports remain 484 × 665 / 300 dpi. The manifest includes physical trim, pixel size, effective DPI, separate back URL and rendering metadata. Rules still come from game data, not the exported snapshot.

After explicit artwork-integration approval, place the manifest and PNGs together under `/published/cards/`, call `loadPublishedCardAssets(manifestUrl, existingAssets)` before mounting consumers, and use its returned library. It validates metadata, retains registered physical aspect, shares original static textures and registers the same fronts for 2D hands. Published PNGs bypass sheet crops, laurel/badge restamps and back baking. All categories receive an independent original back, or a neutral surface if intentionally missing. Do not auto-fetch a publish-preview directory or republish existing documents to migrate materials.

## Review and release boundary

[Review all categories](http://127.0.0.1:5200/experiments/card-fidelity/) against their 2D originals. [Review Tripo](http://127.0.0.1:5191/player-board-lab.html?craft=1&board=tripo&dice=all). Check neutral/warm/dim lighting, normal/low/top camera angles, movement, flips, private/missing faces and the existing interaction/multiplayer suite. Spencer approved daily integration on December 12, 2026; the shared renderer is now used on :5174. The guarded patch from Asset Studio’s `integrations/card-rendering/` was applied after checking all destination baselines. Preserve the approval boundary for future artwork promotions. Master remains a visual review source, not a second authoring system.
