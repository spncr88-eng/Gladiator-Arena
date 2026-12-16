# Approved visuals in daily play — December 12, 2026

Spencer requested integration into `C:/GameDevelopment/Gladiator-Arena` on `local/play`, served at :5174. No commit, backup push, remote deployment or Master/Asset Studio edits are part of this integration.

## Dice

The six selected sculpts are black attack, red attack v2, Black Walnut wood v1.1, bronze shield, Roman iron shield, and gunmetal steel with gold eagle shields. Runtime GLBs live in `public/models/dice/finalized/`, copied from Asset Studio's `releases/dice-tray-2026-12-12/runtime/` after SHA-256 verification. `manifest.json` records the runtime hashes and mesh reductions; `selection.json` preserves the original Studio selections (its source-relative paths refer to Studio).

`src/app/dice/approved/` shares model resources, normalizes their physical size and maps symbols to the actual sculpted face normals. CombatDie and ComponentDie use these assets, including the manual dice box and component previews. The daily black board uses these six sculpts and the white attack die in its inventory slots. Other inventory categories retain their markers. Explicit historical finish studies still show their selected procedural finish.

The manual dice box waits for loaded model meshes before enabling Roll. Existing floating player/attack trays are presentation shells; this asset import does not add combat or roll wiring to those shells. The updated rolling dice are used in the existing draft manual box and automated combat station.

Steel now has four single blocks, two double blocks and two blanks in both tabletop and automated rules. Other rules probabilities are unchanged, including the automated legacy black distribution. Symbol mapping, rather than raw source face numbering, keeps each displayed result correct. Tests verify all eight tabletop faces and the mounted sculpture directions in the shipped GLBs.

## Cards

The guarded shared-renderer patch from Asset Studio's `integrations/card-rendering/` was checked against its 18 destination baselines before applying. Existing approved artwork is retained. Card fronts and backs use original-resolution sRGB artwork, white unlit materials, disabled tone mapping/fog, mipmaps and device-maximum anisotropy. Bodies remain independently lit. See [card-rendering.md](card-rendering.md).

This imports the rendering improvement; it does not republish editable Card Studio documents or substitute different Felix artwork. Future exported fronts use the documented manifest loader and explicit artwork selection.

## Health, stamina and focus

`src/app/scene/digitalVitals/` uses the approved portrait artwork, copied to `public/models/props/digital-status/`. The display replaces visible health/stamina/focus cube tracks. It now uses the saved screen placement in the black player board; physical card dimensions are unchanged.

Daily boards read health and stamina from the current game/board state and focus from the existing character-sheet counter (0–10). Draft boards use their current loadout values. Current and maximum values update independently; there are no fixed demo values. The display is decorative and does not intercept clicks.

Master at :5200 remains visual review. Asset Studio at :5190 remains document/export ownership. Neither service must be running for the daily game's imported assets to load.

## Validation

The full suite passed: 93 files, 406 tests. Production build and lint passed (existing warnings remain). After the final model-loading adjustment, focused dice/resource tests, build and lint were repeated. Browser checks at :5174 confirmed the new board display/cards and black, red and steel sculpts in the component collection, without reported console errors. Main-table control interactions timed out in the browser tool, so a complete interactive playthrough was not verified.

## Black player board promotion

Spencer subsequently requested the black board with dice sockets as the daily default. The verified `character-tray.glb` from the same Asset Studio release is copied to `public/models/props/black-player-board/board.glb` (SHA-256 and release provenance are in the adjacent manifest). Saved layout revision `fc58c6a4-322a-46db-8931-aa2daf1bb196` supplies the adjusted floors, rim widths, card offsets and display placement.

`src/app/scene/blackPlayerBoard/` adapts the imported shell to current game cards, resources and inventory in the main table and opening draft. Its measured 18 × 9 footprint retains the existing 0.42 table scale and board centers. Adjacent references, initiation stacks and trays follow the wider footprint. Rendered card positions and snap targets share the same measured layout. Five rows each have seven sculpted sockets; up to three extra inventory pieces remain visible below each row, preserving the existing ten-die capacity. Overflow attack/armor dice use smaller physical models.

The detailed shell ignores pointer rays; a simple invisible contact surface handles unslotted drops. Shared geometry/materials keep the four copies from duplicating the floor adjustments. Master Design Lab retains its separate reviewed layouts.

Browser verification at :5174 confirmed the black shell, fitted cards and display, a card flip and a drag snapping back into its recess. No console errors were reported. Layout tests cover all four player rotations, table/arena/tray clearance and all ten inventory positions.

## Redraw performance fix

Card preview publication was feeding back into App renders: recreated board settings restarted the card-loading effect, which published again. HeroBoardCards now keys that effect only to actual card choices, CharacterMats memoizes selected sheets, and DigitalVitals redraws only when displayed values change. Regression tests reproduced both unnecessary preview publication and texture redraws before the fix and pass afterward.

On the same loaded `?cam=sheet-d&perf=1` view, the local diagnostic measured 26.2 fps / 92.8 ms p95 before and 59.9 fps / 17.1 ms p95 afterward, with the same 7,569,633 submitted triangles and 722 draw calls. These are local samples, not a guarantee for every machine/view. Spencer reported that the game felt good and requested checking the redraw fix before further GLB work. No additional mesh/texture reduction was applied. Full validation passed: 96 test files / 410 tests, build and lint (warnings remain). The optional `perf=1` overlay is absent in ordinary play.

## Physical dice in inventory slots

Spencer subsequently requested the actual attack and defense dice in the board slots. `SeatedInventoryDie` uses the approved black, red v2, wood, bronze, iron and steel models, with scale, pivot and pose from Studio's `armor-dice-seats.json`, `attack-dice-seats.json` and `red-attack-dice-seats-v2.json`. Their relative socket fits are preserved in `dice-seats.json`, with the saved board seating-height adjustment. The December 15 import adds the approved white dagger D8 from Asset Studio's `releases/dice-standard-2026-12-13/`. The GLB and both metadata files were SHA-256 verified. The white entry in `approvedDice.json` supplies face normals and collision points. The two fitted poses in `metadata/placements.json` are relative to sockets 1-5 and 1-6 in the game, preserving the separate board height adjustment. The four single hits and four blanks retain their existing probabilities. These dice retain row loading and snapping and now expose their physical face normals to the standard tabletop R-key controller.

Geometry and materials remain shared; a convex hull handles picking instead of detailed sculpt raycasts. Browser verification of the loaded daily board showed physical attack and armor dice, no reported console errors, and approximately 60 fps / 18–20 ms p95 (11,824,873 submitted triangles / 1,407 draws). No further GLB reduction was made. All 410 tests across 96 files, production build and lint passed; existing warnings remain.

### Rolling and loose-die contact

Slot dice were initially non-rollable and retained their recessed offset when dropped on a flat surface. `diePlacement.ts` now grounds loose dice using transformed hull vertices, including their current orientation and board scale. Snapping back restores the original socket pose. Tabletop tosses sample absolute landing-surface heights instead of carrying the recessed starting height into the roll. R uses the existing selection, group-selection and held-die paths; roll probabilities remain unchanged.

Regression checks cover every physical face of all six imported dice, repeat rolls, drops onto raised surfaces, restored socket poses, and R for selected, held and grouped dice. All 420 tests across 97 files, build and lint passed (existing warnings remain). Live browser checks confirmed R rolls of black and white attack dice and moving the white die out onto the table; the loaded view remained around 60 fps with no reported console errors.

## Satin gladiator tray finish

Spencer approved importing `Asset-Studio/releases/tray-satin-2026-12-12`, revision `outer-rim-bronze-satin-v3`. All package hashes, the source-model identity and measured model fit were verified. The approved `outerRimFinish.ts` is imported byte-for-byte alongside the release manifest and approval record in `src/app/scene/blackPlayerBoard/`.

The satin treatment is enabled on the shell template's cloned materials after adjustable-floor setup, chaining the floor shader hook. It softens highlights on the black outer frame, inner lip and corners, bronze nameplate and bronze perimeter trim, with a roughness floor of 0.58. The existing optimized GLB, artwork, dice, layouts and interactions are retained. The main table and opening draft share this board adapter.

The loaded daily-game close-up showed the softened frame and bronze highlights with no reported browser errors, at 60 fps / 17.7 ms p95 in the local sample. Production build and lint passed (existing warnings remain); targeted board layout and render-isolation checks passed.

Spencer subsequently requested the small v4 update from the working Studio preview. Imported `publish-preview/tripo-board/outerRimFinish.ts` byte-for-byte and recorded its hash and authorization in `satin-v4-import.json`. The nameplate-side black satin boundary moves inward from z=-3.85 to -3.60 to cover the remaining glossy strip. The opposite edge, side extent, bronze mask and roughness floor stay unchanged. The adjacent v3 approval and release manifest remain historical provenance for the base import.
