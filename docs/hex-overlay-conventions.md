# Gameplay hex overlays (approved look)

Use these instead of inventing new board highlights. Spencer approved this look in December 2026. **Do not restyle it for a new ability** — pass new hexes/colors into the existing components and tokens.

Tokens (widths, opacities, lifts, team presence): [`src/app/scene/hexOverlayTokens.ts`](../src/app/scene/hexOverlayTokens.ts)

Barrel (import from here): [`src/app/scene/hexOverlays.ts`](../src/app/scene/hexOverlays.ts)

Team / zone tints: `DEPLOYMENT_ZONE.colors` in [`src/data/arena.ts`](../src/data/arena.ts) via `deploymentHighlightColor(team)` in `src/rules/deployment.ts`.

Rules stay hex-only. These modules are presentation — never import them from `src/rules/**`.

## What to use

| Need | Component | How |
| --- | --- | --- |
| Ability / AoE / deploy area | `DeploymentZoneOverlay` | `{ color, hexes, occupiedKeys, look: 'zone' \| 'aura', strength? }` |
| Path / range chain | `MovePathOverlay` | `hexes` in order; last hex is the destination. Optional `color` / `destinationColor`. |
| Target ticks on hex corners | `AttackTargetMarks` | `hexes` + `'white' \| 'red'` or any hex string. |
| Occupied-gladiator floor glow | `HexEnergyAura` | One hex, team `color`, `strength`. Used by `look: 'aura'`. |
| Drag-over deploy hex | `deploymentDragHover.ts` | Only while a miniature is dragged — not from bare mouse travel. |

`HexBoard` already draws `DeploymentZoneOverlay` from its `zones` prop. `ArenaScene` is the current caller for when those zones, paths, and marks appear.

## Two looks (do not mix casually)

**`look: 'zone'`** — original red/blue deployment: soft wash, big gate silhouette, neon rim on drag-hover, brighter neon when a miniature sits on the hex. Reuse this for future area effects.

**`look: 'aura'`** — gladiator floor glow (soft edge, inward bleed, traveling wisps). Used for the acting fighter, attack-target hexes, and the all-colors toggle. Corner attack ticks stay in `AttackTargetMarks` and sit higher than the aura.

## Heights (stone top → overlay)

Defined as lifts in `HEX_OVERLAY_LIFT`. Zone wash is on the tile surface. Path rings sit above that. Attack corner marks sit highest (`mark`) so they stay readable over the aura.

## Colors

- Board tints: `DEPLOYMENT_ZONE.colors` (blue is `#0034ff`, not `TEAM_COLORS.B`).
- Path: off-white steps `#f4f1ea`, white destination `#ffffff`.
- Attack ticks: white `#ffffff` or standout red `#ff2a16` (hotter than gladiator crimson `#c4392b`).
- Aura presence: `highlightPresence(color)` — extra glow/fill so team hues read on sandstone. Check order is load-bearing (pink/orange stay on the red boost).

## Adding a future ability or AoE

1. Compute hexes in `src/rules/**` (pure).
2. In the scene, push a `DeploymentZoneSpec` (area), `MovePathOverlay` (chain), and/or `AttackTargetMarks` (ticks).
3. Reuse `HEX_ZONE_STYLE` / `HEX_PATH_OVERLAY` / `HEX_TARGET_MARK`. Do not copy Line/shader snippets into a new file.
4. Keep `raycast={() => null}` on decorative lines so stone hex meshes still receive clicks.

## Do not

- Recreate hex outlines, glow Lines, or the aura shader in a one-off component.
- Change token numbers to “try” a new ability — add a `strength` or a new token key if Spencer asks for a distinct look.
- Import Three/React from the rules engine.
- Put overlay Y values in `src/data` or `src/rules` (those stay axial).
