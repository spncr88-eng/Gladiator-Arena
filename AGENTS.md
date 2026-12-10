# Master Design Lab — shared project destination

Spencer designated one Master Design Lab on December 5, 2026. This is the current destination for approved visual assets across ALL chats in this project.

- Canonical folder: C:/Users/spncr/OneDrive/Documents/ChatGPT/Gladiator Arena/Master-Design-Lab
- Branch: codex/master-design-lab
- Home: http://127.0.0.1:5200/master-design-lab.html
- Board and library: http://127.0.0.1:5200/player-board-lab.html?layout=hero
- Start/reopen: run the project-root OPEN-MASTER-DESIGN-LAB.ps1. Port 5200 is reserved for this master; never silently select a different port.
- Read Master-Design-Lab/MASTER-DESIGN-LAB.md before design work. Inspect current files and git status first; other chats share these files.
- Use the master for approved assets, presentation, and review links. Do not call selected-cards, approved-dice-release, or any older checkout the current Design Lab.
- Keep experiments in separate worktrees or the experiments area. Promote only selections explicitly approved by Spencer, preserve the previous files/history, and update the asset inventory. Browser checkbox state is NOT shared approval.
- Preserve gameplay branches and all older worktrees. Do not blindly merge an older visual directory into the master. Coordinate edits to the same files; do not reset/stash another chat's changes.
- The master is the visual collection, not a claim that every component is integrated into gameplay. Follow the existing ownership guide for gameplay changes.
- These destination instructions supersede older preview addresses and source-of-truth paths in child guides, historical docs, and earlier chat messages.

## Unified playable game (December 5 integration)

The current playable game is also in Master-Design-Lab on codex/master-design-lab, at http://127.0.0.1:5200/?cam=table. It includes the play-modes controls and sounds together with Master character sheets, resources and approved art. Make future approved gameplay changes here; work/play-modes and ports 5188/5190 are historical previews, not the current game. Preserve their files and local changes. Do not direct players to them as current.

## Multi-agent playtest tip (December 6, 2026)

> **LOCAL ITERATION:** Do **not** use this PR → `playtest/live` / Live Host path for day-to-day work on SpencerPC. Use **preview-first local** (`docs/LOCAL-DEV.md`, `.cursor/rules/local-lane-publish.mdc`). Section 6 and `docs/multi-agent-workflow.md` are the **older cloud/PR fallback** only.

Concurrent specialty Project chats (Cards / Gameplay / Arena / Multiplayer) *can* integrate through **`playtest/live`** when Spencer asks for cloud fallback — not a second repo or website. Fetch that tip before new cloud work; open PRs into it; **auto-merge after local validate** (GitHub status checks are not required; never force-push the tip). Live host pulls after merge. Path overlay, standing orders, deploy, rollback: [`docs/multi-agent-workflow.md`](docs/multi-agent-workflow.md) and [`docs/ci-gates.md`](docs/ci-gates.md). Deploy helpers: `tools/playtest/`. Live URL pin lives in Project Context `docs/playtest-link.md`.

### Local specialty lanes (SpencerPC) — primary

Gameplay / cards / **ui** / **components** worktrees use **preview-first** local flow (no GitHub for routine iteration) per `.cursor/rules/local-lane-publish.mdc`. Show Spencer the lane Vite preview ASAP; publish into playable only when he approves / says “ship it” / “publish”.

| Local lane | Worktree | Branch | Preview | Own (stay in these paths) |
| --- | --- | --- | --- | --- |
| Gameplay | `C:\GameDevelopment\Gladiator-Arena-wt\gameplay` | `lane/gameplay-pilot` | :5175 | `src/rules/**`, `src/data/**`, dice / functional HUD wiring |
| Cards | `C:\GameDevelopment\Gladiator-Arena-wt\cards` | `lane/cards-pilot` | :5181 | `public/approved/**`, card art/chrome, card studio data |
| UI | `C:\GameDevelopment\Gladiator-Arena-wt\ui` | `lane/ui-pilot` | :5182 | UI Studio shell + props-only chrome + CSS tokens + stable IDs; music/SFX UI + `public/audio/**` (for now). See `.cursor/rules/local-lane-ui.mdc` |
| Components | `C:\GameDevelopment\Gladiator-Arena-wt\components` | `lane/components-pilot` | :5183 | Dice / cube / token / tray 3D art & materials. See `.cursor/rules/local-lane-components.mdc` |
| Playable | `C:\GameDevelopment\Gladiator-Arena` | `local/play` | :5174 | Approved combined tip only |

## Permanent principles (December 7, 2026) — read first

Concise SoT for every agent (Cursor, Codex, local or cloud). Full text: [`docs/SOURCE-OF-TRUTH.md`](docs/SOURCE-OF-TRUTH.md). Local ritual: [`docs/LOCAL-DEV.md`](docs/LOCAL-DEV.md).

1. **Gladiator Arena first** — do not delay the game for hypothetical multi-game features.
2. **Toolkit vs game** — studio **shells** (Asset / UI / Card as built) stay game-independent (edit, preview, import, configure, export). Gladiator supplies templates, schemas, rules wiring, artwork, and collection styling under collection id `gladiator-arena`.
3. **Collections, not hardcoding** — shells register games as collections so a future title can be added without rewriting studio architecture. No empty “for later” systems; no premature monorepo split.
4. **Preview-first local (portable)** — specialty worktrees show changes on their lane Vite preview ASAP. Publish via `tools/local/publish-to-play*` **only when Spencer approves** (“ship it” / “publish”); combined temp worktree runs test/lint/build once, then playable fast-forwards. No pre-publish full-suite mandate; targeted checks only when needed. Sync with `tools/local/sync-lane.ps1` at new-task start. No mandatory GitHub PR for routine local iteration; GitHub remains backup / history / release (`backup/local-play` auto-pushes in the background after successful publish — agents do nothing extra). Cloud `playtest/live` + Live Host = fallback only — **not** for local iteration; update only when Spencer explicitly asks. Never reset `local/play` with unpublished work. Launcher: `tools/local/start-playable.ps1` (ports 5174/5175/5181/5182/5183).
5. **One Project per game** — isolate knowledge, rules, and assets per title; shared assets only when explicitly reusable and license-noted.
6. **No unrequested AI monitoring** — ordinary scripts (Vite, soft-pull) may run continuously; agents work when Spencer asks.

---

# Gladiator Arena — Agent Guide (Cursor + Codex)

This repository is developed by **two parallel agents** under a permanent division of responsibility, plus **four Project specialty lanes** that PR into the shared playtest tip. Follow this file so gameplay and visual work reinforce the same product without colliding.

| Agent | Role | Default branch | Default worktree |
|-------|------|----------------|------------------|
| **Cursor** | Gameplay development lead | `cursor/combat-d8-overhaul-a424` (historical tip) | repo root |
| **Codex** | Visual development lead | `codex/arena-visuals` | separate Git worktree |
| **Project lanes** | Cards / Gameplay / Arena / Multiplayer | topic branches → **`playtest/live`** | cloud checkouts / worktrees |

**Shared playtest integration branch:** `playtest/live` (December 6 live tip; supersedes `cursor/combat-d8-overhaul-a424` for public playtest merges).  
**Stable visual baseline (do not rewrite):** tag `baseline/codex-arena-v1` → commit `81a7271`.

---

## 0. Game vision

Gladiator Arena is a **digital tabletop board game**. The goal is to recreate the appearance and atmosphere of a **premium physical board game**: highly detailed sculpted miniatures, carefully crafted terrain, and a visually impressive arena.

All visual development should reinforce that tabletop aesthetic. Gameplay should feel like pieces, dice, and cards on that table — not like an unrelated video-game HUD layered on top of unrelated art.

---

## 1. Permanent ownership

### Codex — Visual development lead

Codex owns:

- Gladiator miniatures and their bases
- Weapons, shields, armor, and decorative model details
- Existing hex tile geometry, textures, bevels, materials, and overall appearance
- Arena flooring, walls, gates, pillars, banners, and decorations
- Lighting, shadows, camera presentation, and graphical quality
- Creation, optimization, and **in-game implementation** of 3D assets
- Overall visual consistency and graphical performance

**Implementation authority:** Codex **may and should** modify the game’s rendering / presentation code to ship its work directly. Do **not** only drop standalone assets for Cursor to wire up. Codex should take ownership of the **existing** visual work (including the current stone hex tiles), preserve approved designs, and propose/implement improvements.

### Cursor — Gameplay development lead

Cursor owns:

- Combat mechanics and dice systems (rules + playtest + dice-tray *behavior*)
- Stamina and card systems
- Gladiator attributes and weapon abilities (rules / data / balance)
- Movement rules, hex grid logic, and positioning
- Initiative, turn order, health, and damage
- Game balance and playtesting systems
- UI **functionality** and game state
- AI, multiplayer, and underlying game architecture

Cursor keeps **`src/rules/**` pure** — no React / Three imports in the rules engine.

---

## 2. Development rules (both agents)

1. Keep **gameplay rules independent** of visual presentation.
2. Preserve the **physical tabletop** board-game aesthetic.
3. Visual improvements must **not unintentionally change gameplay** (legal hexes, distances, hit-testing, turns, damage).
4. Gameplay improvements must **not unnecessarily alter approved visuals**.
5. **Coordinate before** modifying shared components or changing board dimensions / hex size / spawn layout that affects both look and rules.
6. Both agents **independently implement and test** runtime changes in the actual running game (`npm test`, `npm run build`, `npm run dev`). Offline asset renders supplement, but do not replace, in-game checks. Documentation-only changes require diff/content review; report honestly when runtime tests were not run.
7. Maintain **separate development branches**; synchronize regularly through **GitHub** (single source of truth).
8. Review and integrate completed work into the **shared game development branch**.
9. **Preserve existing work**; **never force-push** shared branches (`main`, `cursor/combat-d8-overhaul-a424`, `codex/arena-visuals`).
10. Do **not rewrite** `baseline/codex-arena-v1` or other agents’ commits.
11. Cursor Cloud has **verified GitHub read/write**. Always `git fetch` before starting, commit regularly, `git push`, **confirm the push succeeded**, and report sync failures immediately.
12. Do not switch, reset, clean, or stash another agent's checkout. Inspect `git worktree list` and local changes before setup; use your own worktree. Preserve local Blender sources and existing approved assets when synchronizing.

---

## 3. Repository map & path contract

```
src/
  rules/                 # Cursor — pure gameplay
  data/                  # Cursor — defs/tables; board size/spawns = negotiate if visual impact
  app/
    App.tsx              # Cursor shell wiring (Codex only with agreement)
    ui/                  # Cursor — HUD / panels / game-state controls
    dice/                # Cursor — dice tray behavior + current D8 presentation
    scene/               # Codex-primary for presentation; Cursor only for gameplay wiring hooks
public/
  models/
    arena/               # Codex
    gladiators/          # Codex (runtime heroes; may receive optimized uploads via assets branch)
    weapons|props/       # Codex
  audio/                 # Shared — avoid drive-by edits
source-models/           # GITIGNORED — oversized sources (local / asset pipeline only)
tools/miniatures/        # Asset packaging scripts (Codex + local asset helpers)
docs/                    # Shared process docs (coordinate; don’t clobber)
AGENTS.md                # Shared charter — coordinate edits; don’t overwrite peer changes blindly
```

### Codex-owned paths (prefer these for visual PRs)

| Path | Notes |
|------|--------|
| `src/app/scene/HexBoard.tsx` | Hex tiles, materials, seams |
| `src/app/scene/beveledHexGeometry.ts` (+ tests) | Bevel / UV geometry |
| `src/app/scene/stoneTopAssignment.ts` | Texture variant assignment |
| `src/app/scene/ArenaScene.tsx` | Lights, shadows, camera, canvas env |
| `src/app/scene/GladiatorMesh.tsx` | Miniature load/grounding/materials/base presentation |
| `src/app/scene/healthDial/**` | Base/dial presentation if reintroduced visually |
| New files under `src/app/scene/` | Walls, décor, post FX, etc. |
| `public/models/arena/**` | Floor/wall/terrain art |
| `public/models/gladiators/**` | Runtime `hero.glb` and related |
| `public/models/weapons/**`, `public/models/props/**` | Props / separate weapons |
| `tools/miniatures/**` | Optimize/package tooling used to ship runtime models |

**Seven-tile stone test:** keep `STONE_TEST_CLUSTER` (or successor diagnostic) until Spencer approves full-board rollout. Codex owns expanding stone treatment carefully without changing axial gameplay spacing.

### Cursor-owned paths (prefer these for gameplay PRs)

| Path | Notes |
|------|--------|
| `src/rules/**` | Combat, movement, intents, state, abilities |
| `src/data/**` | Dice tables, roster attrs, stamina, playtest knobs; **coordinate** `ARENA_CONFIG` size/spawns |
| `src/app/App.tsx` | Match shell, intent wiring |
| `src/app/ui/**` | Panels, logs, playtest controls, functional HUD |
| `src/app/dice/**` | Dice tray interaction, face tables wiring, roll presentation |
| `src/app/scene/hexMath.ts` | Axial ↔ world — **shared contract**; don’t break spacing |
| `src/app/scene/hexOverlays.ts` | Reuse point for hex zone / path / target / aura FX. Tokens in `hexOverlayTokens.ts`. Guide: [`docs/hex-overlay-conventions.md`](docs/hex-overlay-conventions.md) |

### Shared / negotiate first (high conflict risk)

| Topic | Guidance |
|-------|----------|
| Board radius / `hexSize` / spawn coords | Cursor owns rules impact; Codex owns look — **agree before changing** |
| Tile top height (`STONE_TILE_TOP_Y`) & miniature grounding | Codex implements; Cursor must keep movement/selection aligned |
| Selection / attack / move **highlights** | Cursor defines *when* and currently owns the approved overlay components (`DeploymentZoneOverlay`, `MovePathOverlay`, `AttackTargetMarks`, `HexEnergyAura`). Reuse those + `hexOverlayTokens` — do not restyle per ability. Codex still owns stone/miniature *how they look*. Guide: [`docs/hex-overlay-conventions.md`](docs/hex-overlay-conventions.md) |
| Facing / yaw helpers | Rules/UI may request facing; Codex owns mesh orientation presentation |
| `ArenaScene` camera defaults | Codex; Cursor may add gameplay cameras only with agreement |
| Dice 3D *look* vs dice *rules* | Rules/data = Cursor; if Codex restyles dice to match tabletop premium bar, coordinate so face→result mapping stays correct |
| UI styling and health/stamina displays | Cursor owns behavior, state, input and accessibility semantics; Codex may improve appearance with coordination. Keep displayed values and actions unchanged. |
| `AGENTS.md` / workflow docs | Either may propose; preserve published history when merging — **never wipe the other agent’s latest doc commits** |

### Tracked approved assets (must stay in git unless Spencer replaces them)

- `public/models/gladiators/{axe,sword-shield}/hero.glb`
- `public/models/arena/original/stone_top/stone_0{1..10}_*_color.png`
- `public/models/arena/original/stone_edge_*.png`
- `public/models/arena/original/references/original_arena.png` (+ source_selection, previews, manifest, README)

### Never commit

- `source-models/**` (except README / `.gitkeep`)
- `.env*`, secrets, credentials, keys
- `node_modules/`, `dist/`, caches, agent scratch

See `.gitignore`.

---

## 4. Conflict hotspots (read before editing)

These are the places parallel work most often collides today:

1. **`GladiatorMesh.tsx`** — Was previously treated as Cursor “gameplay hooks.” Under this charter it is **Codex-owned presentation**, with Cursor limited to supplying selection/attack/facing *inputs*. Prefer extracting thin gameplay overlays if both must change often.
2. **`ArenaScene.tsx`** — Codex presentation shell that also receives Cursor game state. Avoid Cursor drive-by lighting edits; avoid Codex changing click/selection contracts.
3. **`ARENA_CONFIG` + temporary cluster spawns** — Visual test spawns on the 7-hex cluster affect play feel. Changing spawns or radius needs a joint note in the PR.
4. **Health dial vs sculpted bases** — Dial is gameplay-readable HP; sculpted bases are visual. Don’t silently reintroduce dials onto Codex bases without a design decision.
5. **Dice tray 3D** — Still Cursor-owned functionally; Codex should not rewrite dice face→damage mapping when restyling.
6. **`assets/miniatures` vs Codex runtime models** — Local heavy optimize may still push GLBs; Codex integrates/implements in scene code. Don’t both rewrite the same `hero.glb` the same day without syncing.
7. **Decorative geometry vs interaction** — Walls, bases, banners, invisible meshes, and effects can intercept raycasts or obscure legal targets. Cursor owns target eligibility and input semantics; Codex must preserve reachability and readability, including at supported camera angles. Visual wall placement does not create a gameplay collision rule.
8. **Scale terminology** — `src/data/arena.ts` describes `hexSize` as center-to-flat-edge, while `hexToWorld` and beveled tile geometry use the flat-top corner-radius convention. Agree and test the contract before correcting comments or refactoring; never silently rescale the board. A screenshot-derived layout is not authoritative game geometry.

### Coordination protocol

Before changing a shared component, post a GitHub PR/issue note naming the branch and base SHA, affected paths, proposed prop/coordinate/input changes, and validation plan. The counterpart acknowledges the boundary change there before implementation; Spencer can resolve disagreements. Work within an unchanged owned presentation boundary can proceed independently.

Before editing this charter, fetch and check open PRs for overlapping changes. Build on the peer's proposal and submit a focused follow-up; do not publish a competing wholesale replacement or push directly to their branch. Record review decisions and final commit SHAs on GitHub. `DEVELOPMENT_HANDOFF.md` is historical context; this charter is the current ownership contract.

---

## 5. Architectural recommendations (make parallel work easier)

These are **recommended follow-ups** (not required to edit this file):

1. **Split presentation vs interaction in scene code**
   - e.g. `GladiatorView` (Codex: mesh, materials, grounding and ring appearance) + `GladiatorInteraction` (Cursor: selection eligibility, event routing, state-to-prop adapter). Cursor supplies indicator state; Codex renders it. Keep logical position/occupancy separate from model lift, scale and cosmetic animation.
2. **Publish a tiny visual contract module**
   - Keep axial coordinates, board topology and gameplay dimensions in pure data/rules modules without React/Three imports. Presentation consumes them through one tested transform.
   - Extract visual surface height, asset contact offsets and indicator styling from `HexBoard.tsx` into a presentation-only metrics module. Rules must never import that module or any scene component. Expose plain typed props/callbacks at the app boundary, not rendering objects in game state.
3. **Keep `ARENA_CONFIG` as the only board-dimension source**
   - Codex reads it for layout; Cursor updates it only with a coordinated PR when radius/size/spawns change.
4. **Stable gameplay props into `ArenaScene`**
   - Document the prop surface (`state`, `legalHexes`, `onMoveTo`, selection ids, yaw offsets). Codex may restyle internals freely if that surface stays stable.
5. **Highlight materials as themable tokens**
   - Cursor sets boolean/state; Codex owns color/mesh of move/attack/select indicators.
6. **Dice face contract tests**
   - Keep unit tests that lock faceIndex/symbol/damage so visual dice restyles can’t silently break rules.
7. **Integration cadence**
   - Short-lived topic branches → reviewed PR → shared game tip; merge the shared tip back into published agent branches. Rebase only unpublished local commits when no peer depends on them.
8. **Asset manifest and visual regression fixtures**
   - Record each runtime asset's units, origin, forward axis, footprint, contact height, source/provenance and runtime path. Retain editable source files locally and publish optimized runtime assets with the code that uses them.
   - Capture the same seeded match, camera and lighting for before/after screenshots (including the seven-tile diagnostic). Check selection, legal movement, target clicks, miniature grounding and dice result readability in the running game.
   - Measure triangles, draw calls, texture memory and frame time against an agreed target device; do not trade input correctness or approved art for a performance number.

These are incremental refactors to agree in separate PRs, not authorization for a broad architecture rewrite as part of a visual asset change.

---

## 6. Branching & GitHub sync

> **BANNER — older cloud/PR fallback.** For SpencerPC day-to-day work, use **local preview-first** (`docs/LOCAL-DEV.md`). Do **not** open GitHub PRs, wait on cloud CI, or wake Live Host for routine local iteration. This section and `docs/multi-agent-workflow.md` apply when Spencer explicitly wants the cloud path.

| Branch | Owner | Purpose |
|--------|--------|---------|
| `playtest/live` | All lanes (integrator) | **Public playtest tip** — only branch the deploy host tracks |
| `codex/master-design-lab` | Master Design Lab / visual collection | Local Master on :5200; promote from playtest when Spencer releases |
| `cursor/combat-d8-overhaul-a424` | Cursor (historical) | Older shared gameplay tip — do not use as live base |
| `codex/arena-visuals` | Codex | Visual development tip |
| `assets/miniatures` | Local asset helpers / Codex-aligned model drops | Optimized runtime models when needed |
| `main` | Published baseline when Spencer promotes | Currently behind game tip visually |

### Cursor workflow

```bash
git fetch origin
git checkout cursor/combat-d8-overhaul-a424
git pull --ff-only origin cursor/combat-d8-overhaul-a424
# optional topic branch: cursor/<topic>-…
npm install && npm test && npm run dev
# commit → push → confirm remote SHA → PR into shared tip if on a topic branch
```

### Codex workflow

```bash
git fetch origin
git worktree add ../gladiator-arena-codex codex/arena-visuals   # once
cd ../gladiator-arena-codex
git pull --ff-only origin codex/arena-visuals
# preserve published history when synchronizing with the shared tip:
git merge origin/cursor/combat-d8-overhaul-a424
npm install && npm test && npm run build && npm run dev
# implement visuals in-engine; commit → push → PR into shared tip
```

### Integration

1. Agent lands work on their default/topic branch and pushes to GitHub.
2. Open PR → **`playtest/live`** (public playtest). Master Design Lab / Cursor historical tips are separate promotion steps.
3. Review checklist:
   - Diff stays in owned paths (or explicitly negotiated files called out).
   - `npm test` / lint / production build still pass (GitHub Actions `validate` when enabled).
   - No accidental gameplay hex/math changes in visual PRs (and vice versa).
   - Approved stone tops not deleted/regenerated; lighting changes include screenshots vs `references/original_arena.png`.
4. After local `npm test` / lint, auto-merge routine lane PRs (`gh pr merge --auto --squash` or squash immediately — status checks are not required; see `docs/ci-gates.md`). **Do not force-push** `playtest/live`. Rebase is reserved for unpublished local commits.
5. After integration, every lane fetches `origin/playtest/live` before new work. The deploy host runs `tools/playtest/pull-live.sh` so live updates without waiting on other unfinished lanes.

### Conflict policy

| Conflict area | Prefer |
|---------------|--------|
| `src/rules/**`, `src/app/ui/**`, dice rules/behavior | Cursor |
| Arena/miniature presentation, `public/models/**`, scene materials/lights/camera | Codex |
| Board dimensions / spawns / hex spacing | Joint agreement (document in PR) |
| `AGENTS.md` process text | Merge both intents; don’t discard the other’s latest sync rules |
| `ArenaScene` lighting taste | Latest Spencer-reviewed screenshot |

---

## 7. Visual quality bar (Codex)

- Authoritative concept: `public/models/arena/original/references/original_arena.png`
- Tops: the ten `stone_top` PNGs **as supplied** unless Spencer authorizes replacement — do not casually redraw/recolor/sharpen
- Bevels/sides: quiet edge treatment (no top-face crack projection onto bevels)
- Keep hex math **flat-top axial**; don’t break gameplay spacing
- Show 7-tile (or agreed diagnostic) before expanding to full radius
- Optimize for tabletop readability and performance in the real client, not only offline viewers

---

## 8. Current status snapshot

| Item | Value |
|------|--------|
| Playtest tip | `playtest/live` (fetch before work; deploy host tracks this) |
| Master Design Lab tip | `codex/master-design-lab` (local :5200 collection) |
| Historical Cursor tip | `cursor/combat-d8-overhaul-a424` |
| Codex tip | `codex/arena-visuals` (merge playtest tip after integrations) |
| Visual baseline tag | `baseline/codex-arena-v1` → `81a7271` |
| `origin/main` | Behind game tip visually until promoted |
| Cursor Cloud GitHub | Verified R/W; GitHub is SoT |
| Handoff context | `DEVELOPMENT_HANDOFF.md` |
| Asset sync details | `docs/asset-sync-workflow.md` |
| Multi-agent playbook | `docs/multi-agent-workflow.md` + Project Context copy |

When in doubt: **preserve gameplay**, **preserve approved art**, **narrow diffs**, **screenshot before expand**, **push and verify**.
