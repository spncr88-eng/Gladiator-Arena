# Stone player boards

The December 2, 2026 design uses Spencer's supplied
`roman_gladiator_stone_player_board.png`. `stone-player-board.png` is the prepared
1448 x 1086 RGBA master: the printed yellow/purple cubes were removed to expose
empty wells and the exterior backdrop was made transparent using the built-in
image-generation editor. The exact edit prompt is in `stone-player-board-prompt.txt`.
Output SHA-256: `06c29addbdff8e430c682560cfcffc19df37da039a32657bd40f32da1e706479`.

The previous `character-sheet.png` is retained unchanged for provenance/rollback:
1536 x 1024; SHA-256 `9ba21af0524f0904e23fdcaa800d25cb36b3c2f92a14317156ffd667091b7c22`.

## Presentation and color

Four physical boards sit on the four sides of the existing 26 x 26 table and face
their respective players. Each has a thin beveled backing with rounded corners,
a matte lit artwork surface, and cast/received shadows. The carved relief and
wells are illustrated surface details, not newly sculpted 3D recesses.

`characterMatArtwork.ts` records the source dimensions, UV crop and faction-color
regions. GPU sampling crops the transparent margin to x18/y42, 1412 x 1004 without
resizing or editing the PNG. The cropped proportions are preserved on the board.

The existing palette is retained: red A, navy blue B, forest green C, amber-yellow D.
One texture serves all seats. `characterMatMaterial.ts` dyes red pixels only inside
the banners, heading plaques and emblem backgrounds; stone, gold icons, engraving
and frames retain their original colors. Yellow retains the approved pale gold
lettering/laurels and thin umber contrast shadows; its portrait title remains
slightly darker. Stamina, Focus, group headings and emblem backgrounds use the
same yellow treatment as the banners. No lighting changes.

## Placement contract

`src/app/scene/characterMatLayout.ts` remains the source of presentation anchors:

- Artwork width = 3.6 x 1412 / 1004 (about 5.063), depth 3.6; 0.025 rim per side,
  thickness 0.05. Width shrank from 5.4 to preserve the new art's aspect ratio.
- Underside rests at TABLE.topY (-0.02); image contact Y=0.031, unchanged.
- A center (-10.8,-0.8) in X/Z, yaw -pi/2; B (+10.8,-0.8), yaw +pi/2.
- C center (0,-10.8), yaw pi; D (0,+10.8), yaw 0. Seat centers/yaws are unchanged.
- These are presentation seats, not additional gameplay teams.

`CHARACTER_MAT_SLOTS` now matches the supplied design:

| Region | Wells |
| --- | ---: |
| Offense: attack | 7 |
| Offense: power | 7 |
| Offense: mastery | 7 |
| Gladiator | 6 |
| Defense | 7 |
| Reactions | 4 |
| Stamina | 6 |
| Focus | 6 |

Portrait and five equipment anchors remain available. Exported pixel coordinates
are relative to the cropped image; source coordinates are converted internally.
`characterMatPoint(player,pixel)` returns the world surface contact. Separate
pieces should add their own half-height above it. Future inventory/dice/card
behavior must use these new anchors rather than hardcoded old pixel coordinates.
Power and Reactions are currently artwork/placement anchors, not new game rules.

Mat meshes opt out of gameplay raycasting. Arena, hexes, miniatures, table,
camera, lighting, App, rules, dice behavior and UI are unchanged by this update.

## Manual stamina and focus cubes

Each board starts with six yellow stamina cubes and six purple focus cubes.
Shared cube geometry has equal 0.115-unit XYZ dimensions and 0.006 edge bevels,
fitting the new approximately 0.129-wide wells. Snap radius is 0.1. Only sizing
and anchors changed; the existing manual interaction is retained.

Drag onto a vacant matching resource slot to snap, or park on the table. Occupied
positions, wrong resource slots, arena, dice tray and off-table drops return the
piece to its previous placement. Escape, pointer cancellation and window focus
loss cancel the drag. OrbitControls are restored to their captured value.

These props remain independent of combat resource values and match reset.
Reloading restores all 48 starting placements; placement is not persisted or
synchronized for multiplayer. No physics or new gameplay effects were added.
The isolated interaction boundary was acknowledged by Cursor in PR14.
The new artwork/anchor contract is recorded in coordination issue #8 and PR16.

## Verification

- `npm test`: 92 tests pass, including artwork well counts, all seat transforms,
  tabletop/arena/tray clearance, cube fit, snap/occupancy and cancellation helpers.
- `npm run build` passes; existing large-bundle warning remains.
- `npm run lint`: no errors; existing warnings are in untouched files.
- Actual game inspected in four close views and the full-table view. Yellow cube
  and purple cube were individually parked and returned to their new wells;
  emptied wells contain no printed duplicates. No browser console errors.
- `review/stone-board/` contains matching-camera yellow before/after, all four
  faction close views, table overview, and the parked-cube check.
- Preview cameras: `?cam=table`, `?cam=sheet-a` (red), `?cam=sheet-b` (blue),
  `?cam=sheet-c` (green), `?cam=sheet-d` (yellow).
