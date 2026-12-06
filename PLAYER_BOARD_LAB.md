> Current destination: **[Master Design Lab](http://127.0.0.1:5200/master-design-lab.html)**. See [MASTER-DESIGN-LAB.md](MASTER-DESIGN-LAB.md) for startup and current selections. Earlier setup notes below are historical.

# Player Board Design Lab

A separate, populated 3D design study. It does **not** replace the current player boards or connect to match state. Approval and a separate integration change are required before any layout becomes a gameplay board.

## Open the lab

From this checkout:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5180 --strictPort
```

Open **http://127.0.0.1:5180/player-board-lab.html**. The existing game is still available at `/`; the independent Codex game preview on port 5179 is untouched.

The normal production build remains unchanged. To build both game and lab:

```sh
npx tsc --noEmit -p tsconfig.app.json
npx vite build --config vite.lab.config.ts
npx vite preview --config vite.lab.config.ts --host 127.0.0.1 --port 5181
```

Open `/player-board-lab.html` on the preview server. This separate build is written to `dist/player-board-lab/`.

## Approved hero board

The lab now opens to the approved limestone-and-bronze hero board. It has five equal 41 × 63 mm equipment slots in the body arrangement, OFFHAND and MAIN HAND labels, and a larger 70 × 120 mm gladiator slot. The existing portrait remains a sample while replacement art is deferred.

All five recessed dice trays hold ten sample D8s; Attack starts with six, including white dagger dice. Stamina and Focus each hold ten cubes. Starting, Developed and Full capacity previews show the reserved progression space. Red, blue, green and yellow change the recessed fabric. Click any card for Fit, 150% or 200% inspection; all eight supplied December 3 weapon cards are available in Main Hand.

The hero deck uses the approved art for its warm limestone, narrow Roman border and header. Actual mesh holes, bronze lips, woven lining, beveled components and local contact shading provide the physical depth. Its scene lighting is local to the lab. See the [hero asset manifest](public/models/props/player-board-lab/hero/README.md) for dimensions, provenance and browser captures.

Current validation: 101 tests in 25 files, normal game build, separate lab build and scoped lab lint pass. Browser checks cover all four colors, full capacity, empty pockets, gameplay/overhead cameras and card zoom.

## Earlier layout studies

The three earlier studies below remain under **Earlier layout studies**. Their adjustable dimensions and original rendering are preserved; they are not new alternatives to the approved hero board.

| Layout | Arrangement | Default dimensions |
| --- | --- | --- |
| Imperial | Identity/resources left, body-shaped equipment center, dice/reactions right | 13.8 × 9.2 |
| Duelist | Taller two-column board, equipment left, identity/combat tracks right | 11.8 × 10.6 |
| Triptych | Independent identity, equipment and combat stone tablets | 15.2 × 9.4 overall |

Dimensions are scene units for this enlarged study, **not the final live-table footprint**. The five equipment cards all default to 1.2 × 1.8 upright: helmet above cuirass, greaves below, shield and weapon at its sides. Both weapon images are contained within that same physical card footprint without stretching their artwork.

## Experiment

- Switch layouts using the three tabs; select any of the four existing faction colors.
- Adjust common equipment-card width, aspect ratio, spacing, board width and board depth. Fit warnings identify overlaps and pieces outside the slab boundaries; extreme settings intentionally remain available for experimentation.
- Show or hide representative cards, dice and resource cubes.
- Select the original Gladius or Battle Axe weapon artwork.
- Click a card on the table, or use **Inspect cards**, for an enlarged view. Close or Escape returns to the table.
- Drag to orbit, right-drag to pan, scroll to zoom. Camera sliders, target controls, Player view and Overhead provide repeatable views.
- Settings save separately for each layout in this browser. **Reset this layout** restores its dimensions/camera, keeping its color.
- **Export this design** downloads JSON containing settings and calculated component rectangles. Send that file with feedback to preserve an exact proposal. Import is not implemented.

## Rendering and modularity

The lab uses the project's React Three Fiber/Three renderer, ACES tone mapping, the current ArenaScene light values and OrbitControls bindings. It directly imports the existing TableSurface, faction material treatment, D8 geometry/face textures, and resource-cube metrics. Samples use the existing cube colors/material recipe and square XYZ proportions. The board surface uses existing sandstone color/normal/roughness maps; border art comes from the current stone-board master.

The light rig is copied locally rather than extracting a shared component during parallel development. If ArenaScene lighting changes, compare and synchronize this copy in a coordinated follow-up. Dice and cubes are static populated examples; no dice physics, resource accounting or gameplay actions are added. Their display scale is adapted to the enlarged study.

| Module | Responsibility |
| --- | --- |
| `src/app/scene/playerBoardLab/layout.ts` | Presets, dimensions, component rectangles, input sanitization and fit checks |
| `LabPieces.tsx` | Stone surfaces, artwork patches, labels, sample dice and cubes |
| `LabScene.tsx` | Slab/card/track assembly and camera/light presentation |
| `textures.ts` | Existing asset crops and representative card-face composition |
| `DesignLab.tsx` | Lab-only controls, persistence, export and card inspector |
| `lab.css` | Separate workshop interface; no game stylesheet changes |
| `main.tsx`, `player-board-lab.html` | Independent application entry point |

Gladius/Battle Axe are supplied original card artwork. Armor, gladiator and reaction faces are **layout samples** composed from existing approved art, not new finished rules cards. Printed weapon values are not connected to combat calculations. See the [asset manifest](public/models/props/player-board-lab/README.md).

## Isolation and coordination

Topic branch: `codex/player-board-design-lab`, based on `codex/arena-visuals` at `1795ab0` (includes shared `c2aede2`). Every changed path is newly added. No existing App, rules, dice behavior, character mats, resource interaction, arena, board coordinates or gameplay UI files are modified. No shared branch is merged by this task.

Coordination: [Cross-Agent Synchronization and Coordination, issue 8](https://github.com/spncr88-eng/Gladiator-Arena/issues/8). Current player-board approval in PR16 remains independent. Future inventory integration must be agreed with Cursor; components should consume presentation props instead of storing match state.

## Validation

- 97 tests in 24 files pass, including five new tests for preset fit, identical upright equipment footprints/body arrangement, overlap reporting and persisted input validation.
- Normal game production build and separate multi-entry lab build pass.
- TypeScript and scoped lab lint pass.
- Browser checks cover all layouts, all themes, populated/empty views, weapon switching, sliders and conflict recovery, camera controls, card enlargement/Escape, persistence and downloaded JSON.
- Final renders were visually inspected after correcting surface layering. Historical development HMR errors disappeared on a fresh load; no new console errors were observed after the final reload.
- Review screenshots: [Imperial](public/models/props/player-board-lab/review/imperial.jpg), [Duelist](public/models/props/player-board-lab/review/duelist.jpg), [Triptych](public/models/props/player-board-lab/review/triptych.jpg), [card inspection](public/models/props/player-board-lab/review/card-inspection.jpg).

The lab build reports the existing large Three/physics bundle warning; this work does not perform a shared bundle refactor. Production visual polish and live-table scaling follow layout approval.

