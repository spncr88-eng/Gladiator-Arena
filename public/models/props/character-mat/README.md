# Empty tabletop character mats

Uses Spencer's **second** supplied image, `ChatGPT Image Dec 1, 2026, 11_39_35 PM-1.png`.
The populated example is not used. `character-sheet.png` is a byte-for-byte copy:
1536×1024, 2,797,337 bytes, SHA-256
`9ba21af0524f0904e23fdcaa800d25cb36b3c2f92a14317156ffd667091b7c22`.
No regeneration, retouching, cropping or texture resizing.

Four physical flat player boards sit on the four sides of a 26 × 26 table,
facing their respective players. Each has the original 3:2 art, a thin rounded
dark backing, a matte lit surface and cast/received shadows. Illustrated recesses
are printed artwork, not extruded geometry. All game-piece spaces remain empty.

## Placement contract

`src/app/scene/characterMatLayout.ts` is the presentation source of truth:

- Image face 5.4 × 3.6; backing adds a 0.025 rim on each side; thickness 0.05.
- Underside rests at TABLE.topY (-0.02); image surface Y=0.031.
- Player A center (-10.8,-0.8) in X/Z, yaw -π/2; B (+10.8,-0.8), yaw +π/2.
- C center (0,-10.8), yaw π; D (0,+10.8), yaw 0. These are presentation seats,
  not extra gameplay teams; the existing two-gladiator match remains unchanged.
- Red A uses the original material. Blue B, green C and yellow D selectively
  tint the burgundy accents in `characterMatMaterial.ts` before normal lighting.
  Red-dominance masking preserves gold, stone and text. All four use the same
  original PNG; no new generated textures or generation credits.
- Yellow follows Spencer's December 2 gold-lettered reference: rich amber-gold
  banners with pale gold SPQR, lettering and laurels. Stamina/Focus headings and
  all four dice-icon plaque backgrounds use the same yellow treatment as the
  banners; only the Gladiator portrait title retains its deeper background.
  Original glyph shapes and relief shading are retained, with thin dark umber
  outlines/shadows on neighboring fabric. Sculpted equipment/dice icons and frames
  stay gold. Original fabric shading and weathering remain visible.
  Explicit faction-panel bounds exclude stone engraving and weathering from
  the treatment. Other seats, source PNG and printed layout remain unchanged.
  `review/yellow-gold/` contains matching-camera before/after game screenshots.
- A small depth offset prevents the printed face fighting its backing at distant
  camera angles, without changing slot contact heights.
- Table depth grew from 18 to 26; width/height are unchanged. Backings have at
  least 0.375 tabletop-edge clearance and 0.175 arena-base clearance. The dice
  station's existing TABLE-based placement moves its visual/physics frame 4
  units along +Z to the expanded corner. Tray bounds intersect none of the mats.

`CHARACTER_MAT_SLOTS` records pixel centers for eight spaces per dice row, six
stamina spaces, six focus spaces, portrait and equipment areas.
`characterMatPoint(player,pixel)` converts these to world surface-contact points.
Future separate pieces should add their half-height above the returned surface.
Dice pockets are approximately 0.18–0.20 world units wide, so inventory/display
pieces need a suitable scale distinct from the large rolling-tray dice.

Mat meshes opt out of gameplay raycasting. Coordinate subsequent rules/state/input
behavior with Cursor; Codex owns its visual implementation.

## Manual stamina and focus cubes

Each sheet starts with six yellow stamina cubes and six purple focus cubes.
`ResourceCubes.tsx` uses shared geometry/materials: equal 0.14-unit XYZ dimensions,
with a 0.007-unit edge bevel, resting above the existing slot contact coordinates.
The reference colors are Spencer's supplied yellow/purple cube image.

Drag a cube onto a vacant matching resource slot to snap it into place, or park it
on the table. Occupied positions, wrong resource slots, arena, dice tray and
off-table drops return it to its previous placement. Escape, pointer cancellation
and window focus loss cancel a drag. Camera controls are locked only for the drag
and restored to their captured value. Cubes do not share drag state with miniatures.

These are manual tabletop props, independent of combat resource values and match
reset. Reloading the page restores all 48 starting placements; placements are not
persisted or synchronized for multiplayer. No physics or gameplay effects added.
Cursor acknowledged the isolated input boundary in PR14 comment 7351564122.

## Preview and verification

- Default camera frames the enlarged table; `?cam=table` is an aligned overview.
  `?cam=sheet` / `?cam=sheet-b`: blue B; `?cam=sheet-a`: red A;
  `?cam=sheet-c`: green C; `?cam=sheet-d`: yellow D.
- 83 tests pass, including clearance, image aspect, slot bounds and orientation.
  Production build passes; lint has no errors and existing warnings.
- Actual game inspected at board distance and all four close views; image orientation
  and empty spaces verified. Inspection tabs have no browser console errors.
  Existing tabletop dice roll completes in the new corner.
- `review/four-seats/` contains actual game screenshots of the square table and
  each color. Arena geometry, artwork, lighting, miniatures and rules are unchanged.
