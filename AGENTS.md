# Gladiator Arena — Agent Guide (Cursor + Codex)

This repository is developed by **two parallel agents**. Follow this file so gameplay and arena-visual work do not collide.

| Agent | Primary focus | Default branch | Default worktree |
|-------|---------------|----------------|------------------|
| **Cursor** | Gameplay, rules, UI, dice, combat | `cursor/combat-d8-overhaul-a424` | repo root |
| **Codex** | Arena environment & graphical quality | `codex/arena-visuals` | separate Git worktree |

**Stable baseline (do not rewrite):** tag `baseline/codex-arena-v1` → commit `81a7271`  
(`Raise miniature bases onto hex tile tops` — approved stone tops, clean bevels, mid lighting, runtime GLBs.)

---

## 1. Repository map

```
src/
  app/
    scene/          # 3D arena (Codex-primary for visuals; Cursor owns gladiator gameplay hooks)
    dice/           # Dice 3D + materials (Cursor)
    ui/             # HUD / panels (Cursor)
    App.tsx         # Shell wiring (Cursor; Codex only with agreement)
  rules/            # Match / combat / movement (Cursor — do not edit for visuals)
  data/             # Arena config, dice data (Cursor; Codex may propose arena radius/size with review)
public/
  models/
    arena/          # Approved sandstone textures + references (Codex)
    gladiators/     # Runtime hero.glb miniatures (shared read; local asset agent writes)
    weapons|props/  # Optional (Codex for props/terrain décor)
  audio/            # Theme (shared; avoid drive-by edits)
source-models/      # GITIGNORED — oversized Tripo sources (local only)
docs/               # Workflow docs (either; keep in sync)
```

### Tracked approved assets (must stay in git)

- `public/models/gladiators/{axe,sword-shield}/hero.glb`
- `public/models/arena/original/stone_top/stone_0{1..10}_*_color.png`
- `public/models/arena/original/stone_edge_*.png`
- `public/models/arena/original/references/original_arena.png` (+ source_selection, previews, manifest, README)

### Never commit

- `source-models/**` (except README / .gitkeep)
- `.env*`, secrets, credentials, keys
- `node_modules/`, `dist/`, caches, agent scratch

See `.gitignore`.

---

## 2. Ownership (path contract)

### Codex owns (visual arena)

Prefer changes only under:

| Path | Notes |
|------|--------|
| `src/app/scene/HexBoard.tsx` | Hex tiles, materials, seams |
| `src/app/scene/beveledHexGeometry.ts` (+ tests) | Bevel / UV geometry |
| `src/app/scene/stoneTopAssignment.ts` | Texture variant assignment |
| `src/app/scene/ArenaScene.tsx` | Lights, shadows, canvas env **with care** (Cursor may share lighting taste) |
| `public/models/arena/**` | Textures, references, props for floor/walls |
| `public/models/props/**` | Arena décor |
| Future: walls, banners, sand ring, post FX | New files under `scene/` + `public/models/` |

**Seven-tile stone test:** keep `STONE_TEST_CLUSTER` until Spencer approves full-board rollout.

### Cursor owns (gameplay)

| Path | Notes |
|------|--------|
| `src/rules/**` | Combat, movement, intents, state |
| `src/data/**` | Spawns, dice tables, arena radius (coordinate with Codex if size changes) |
| `src/app/App.tsx`, `src/app/ui/**` | Shell, panels, playtest |
| `src/app/dice/**` | Dice tray, symbols, materials |
| `src/app/scene/GladiatorMesh.tsx` | Selection, facing, combat rings — **coordinate** with Codex on Y/grounding |
| `src/app/scene/hexMath.ts` | Axial ↔ world (shared; don’t break spacing) |
| `src/app/scene/healthDial/**` | Legacy / unused dial |

### Shared / negotiate first

- `GladiatorMesh.tsx` grounding (`STONE_TILE_TOP_Y`)
- `ArenaScene.tsx` lighting (currently tuned — don’t “improve” without a screenshot review)
- `ARENA_CONFIG` hex size / radius
- Anything that changes hit-testing or movement hexes

---

## 3. Parallel development rules

1. **No force-push** to `main`, `cursor/combat-d8-overhaul-a424`, or `codex/arena-visuals`.
2. **No rewriting** `baseline/codex-arena-v1` or other agents’ commits.
3. **One concern per PR/commit series** — Codex: visuals only; Cursor: gameplay only.
4. **Don’t discard** uncommitted work in another worktree; don’t `git clean -fdx` another agent’s tree.
5. Prefer **merge or rebase onto latest Cursor game branch** before asking for integration — resolve only in owned paths.
6. If both must touch the same file: smallest possible diff; call it out in the PR; prefer Cursor to land gameplay first, then Codex rebases.
7. **GitHub is the single source of truth.** Cursor Cloud has **verified read/write** access to this repository. Always `git fetch` relevant branches before starting work, commit completed work regularly, `git push` and **confirm the push succeeded**, and report sync/credential failures immediately. Do not rely on offline-only local tips.

### Recommended Codex worktree (local or VM)

```bash
# From a clone that already has baseline/codex-arena-v1 (or current game tip)
git fetch origin
git worktree add ../gladiator-arena-codex codex/arena-visuals
cd ../gladiator-arena-codex
npm install
npm run dev
```

Cursor continues in the primary checkout on `cursor/combat-d8-overhaul-a424`.

---

## 4. How Codex changes get reviewed & integrated

1. **Codex** commits on `codex/arena-visuals` (or `codex/<topic>-…`).
2. Spencer (or Cursor) opens a PR: `codex/arena-visuals` → `cursor/combat-d8-overhaul-a424` (or `main` once that is current).
3. **Review checklist**
   - Diff limited to Codex-owned paths (or explicitly negotiated files).
   - Gameplay tests still pass: `npm test` / `npx tsc --noEmit`.
   - No deleted approved `stone_top` textures; no regenerated cracks on bevels.
   - Lighting not accidentally re-brightened/darkened unless requested.
   - Screenshots of 7-hex (or full board) vs `references/original_arena.png`.
4. **Integrate** with a normal merge commit (or rebase + FF). Do **not** squash away Cursor commits.
5. After merge, Codex rebases `codex/arena-visuals` onto the updated game branch before the next visual pass.

### Conflict policy

| Conflict area | Prefer |
|---------------|--------|
| `rules/`, `ui/`, dice | Cursor |
| Arena textures, HexBoard, bevel geom | Codex |
| `ArenaScene` lighting | Latest reviewed screenshot / Spencer decision |
| `GladiatorMesh` Y / shadows | Keep flush-on-tile behavior; Codex asks before large Y changes |

---

## 5. Visual quality bar (Codex)

- Authoritative look: `public/models/arena/original/references/original_arena.png`
- Tops: the ten `stone_top` PNGs **as supplied** — do not redraw/recolor/sharpen
- Bevels/sides: quiet edge treatment (no top-face crack projection)
- Keep hex math flat-top axial; don’t break gameplay spacing
- Show 7-tile test before expanding to full radius

---

## 6. Current status snapshot (for agents)

| Item | Value |
|------|--------|
| Latest working game | `cursor/combat-d8-overhaul-a424` (includes handoff + baseline; fetch before starting) |
| Visual baseline tag | `baseline/codex-arena-v1` → `81a7271` (do not rewrite) |
| `origin/main` | Behind the game tip visually (capsule/HealthDial era); publish when Spencer asks |
| Codex branch | `codex/arena-visuals` (rebase onto Cursor game tip after merges) |
| Cursor Cloud GitHub | **Verified R/W** — fetch / commit / push from Cloud; GitHub is SoT |
| Asset branch (models only) | `assets/miniatures` (see `docs/asset-sync-workflow.md`) |
| Handoff | `DEVELOPMENT_HANDOFF.md` on the game tip |

When in doubt: **preserve gameplay**, **preserve approved art**, **narrow diffs**, **screenshot before expand**.
