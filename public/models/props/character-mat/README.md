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
- Yellow uses darker golden ochre faction fabric with the master's original
  gold SPQR/wreaths, typography, laurels and metallic icons. There is no black-ink
  replacement. A one-source-pixel dark umber outline and subtle 1.5-pixel shadow
  affect only neighboring fabric around lettering/laurels, preserving the gold.
  Explicit faction-panel bounds exclude stone engraving and weathering from
  the treatment. Other seats, source PNG and printed layout remain unchanged.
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

No inventories, live stats, snap/drop logic, physics colliders or gameplay effects
are introduced. Mat meshes opt out of gameplay raycasting. Coordinate subsequent
rules/state/input behavior with Cursor; Codex owns its visual implementation.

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
