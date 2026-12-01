# Gladiator Arena — Development Handoff

**Prepared:** 2026-12-01 08:04 America/Los_Angeles (PST)  
**Repository:** https://github.com/spncr88-eng/Gladiator-Arena  
**Purpose:** Full transfer to a new Cursor Cloud agent with verified GitHub read/write access.  
**Constraint for this handoff agent:** No new gameplay/visual development was started; this document and related sync artifacts only.

---

## 1. Executive snapshot

Gladiator Arena is a browser digital-tabletop prototype: pure TypeScript rules (`src/rules`) + React / React Three Fiber presentation (`src/app`).

| Layer | State |
|-------|--------|
| Combat dice data + ability engines + unit tests | **On `main`** and included in the game tip |
| Live match combat | **Simplified** — direct HP damage; armor/abilities not wired into `resolveWeaponAttack` |
| Interactive dice playtest UI (`PowerDiceBox`) | **Working** — green/blue ability sessions + armor absorption preview |
| Arena visuals + GLB miniatures | **On game tip branch**, not merged to `main` |
| Parallel Cursor/Codex process docs | **On game tip** (`AGENTS.md`) |
| GitHub Cloud write access | **Verified** via `test/cloud-github-sync` |

**Recommended checkout for continued development:**

```bash
git fetch origin
git checkout cursor/combat-d8-overhaul-a424
npm install
npm test
npm run dev
```

---

## 2. Branches and commit hashes (authoritative)

All of the following heads were confirmed on `origin` at handoff time.

| Branch | Tip SHA | Role |
|--------|---------|------|
| `main` | `ece1f32c3cb442d974283669dbe0bdaae6928207` | Published baseline: dice/combat systems + asset workflow docs; still uses capsule pawns + HealthDial |
| `cursor/combat-d8-overhaul-a424` | `0a9cdac9889bd110318ebac1a789b2ff714521e0` | **Default Cursor/game branch** — miniatures, stone 7-hex test, facing/rotate, AGENTS.md |
| `codex/arena-visuals` | `0a9cdac9889bd110318ebac1a789b2ff714521e0` | Codex visual branch; **currently identical tip** to Cursor game branch |
| `assets/miniatures` | `57e0daa49fb8ccc32eef4fecfd54b76a7d117370` | Local asset-agent branch: optimized `hero.glb` + packaging tools |
| `test/cloud-github-sync` | `5640cf7140473fe72d4e6b8841257a94a26e0458` | Credential probe only (`cloud-github-sync-test.txt`); safe to delete later |
| `cursor/development-handoff-06ae` | tip = this doc atop `0a9cdac` | Handoff documentation only (no gameplay changes) |

### Important annotated tag

| Tag | Target | Meaning |
|-----|--------|---------|
| `baseline/codex-arena-v1` | `81a72717f15afe5d5f9b992dbb78bcbcfed24d8c` | Approved visual baseline: stone tops, quiet bevels, mid lighting, GLBs flush on tile tops. **Do not rewrite.** |

`AGENTS.md` already referenced this tag; it was missing on GitHub and is included in this handoff push/bundle.

### Branch relationship (simplified)

```
main (ece1f32)
  ├─ assets/miniatures (57e0daa) — GLBs + tools
  ├─ test/cloud-github-sync (5640cf7) — sync probe
  └─ cursor/combat-d8-overhaul-a424 / codex/arena-visuals (0a9cdac)
         includes 57e0daa…81a7271 visual/game integration
         + 0a9cdac AGENTS.md / gitignore / parallel-dev prep
```

**Open PRs at handoff:** none listed by GitHub API.

---

## 3. Completed features and changes

### 3.1 Combat dice system (on `main`)

Modular Armada-inspired **custom D8** combat dice:

| Color | Role | Face table (summary) |
|-------|------|----------------------|
| **Red Power** | Weapon damage | Options **C / D / E** (default **E**: 3 blank · 1 hit · 3 double · 1 crit · avg 1.0) |
| **Black Martial** | Reliable damage | 1 blank · 6 hit · 1 crit · avg 0.875 |
| **Blue Finesse** | Skill / fight manipulation (no weapon damage) | 2 Recover · 2 Precision · 2 Kick · 1 Sand · 1 Instinct |
| **Green Mastery** | Weapon-mastery utility (no damage) | 2 Reroll · 2 Lock · 2 Commit · 1 Special · 1 Wild |
| **Bronze / Silver / Gold armor** | Absorption only | Bronze 4/4 · Silver 3/5 · Gold A 3/3/2 or Gold B 3/4/1 |

Supporting work shipped:

- Beveled octahedron geometry, face textures, glyph art (Power / Finesse / Martial / Mastery / Armor)
- Dice tray scene with settle steering toward rules faces
- Black obsidian / green jade edge materials
- Playtest panel for pool counts + red/gold table toggles
- Background arena theme audio (`public/audio/arena-theme.mp3`)

### 3.2 Ability engines (rules + dice-box UI; not live match path)

Implemented under `src/rules/greenAbilities.ts`, `blueAbilities.ts`, `armorResolve.ts`, exercised in Vitest and `PowerDiceBox`:

**Green**

- Reroll another die (voluntary reroll cap)
- Lock (protects from cancel / forced reroll; armor may still absorb)
- Commit (spend stamina → roll one bonus die of chosen color; max 1 / attack in playtest)
- Wild → convert to another green face
- Special → placeholder notice until weapon abilities exist

**Blue**

- Recover (+stamina)
- Precision (disable placeholder Block / Heavy Block / Parry for this attack; stacking undecided)
- Kick → combined push plan (cap 2 hex, −1 stamina once; collision hooks pending)
- Sand → remove one armor die from this attack’s defense pool
- Instinct → placeholder until personal abilities exist

**Armor**

- Shield / Double Shield absorb damage; excess protection wasted
- Armor does **not** cancel attack dice

### 3.3 Match loop (working)

Phases: `initiative` → `chooseOrder` → `activation` → `betweenRound` → `matchOver`

- Initiative: blue **d6** pools per gladiator, lexicographic team compare, reroll on full ties
- Activation: alternate teams; move once + attack once per activation
- Movement: BFS within **blue attribute** hex allowance; occupied hexes blocked
- Attack: adjacent enemy only; `resolveWeaponAttack` sums offensive face damage → HP
- HP: max/start **6**; defeat at 0
- Stamina: max/start **3**, +1/round; costs defined for sprint/powerAttack/dodge but not fully spent by live intents yet
- Winner: last team with living gladiators
- Combat log + dice tray events for initiative / combat rolls

### 3.4 Health dial (Option A) — on `main` presentation

Camera-facing base dial with HP number window + stamina pips under the bezel. Present on `main` capsule pawns; **hidden/removed on game tip** so sculpted miniature bases read clearly.

### 3.5 Asset pipeline

- `source-models/` gitignored (local high-res Tripo only)
- `public/models/gladiators/{axe,sword-shield}/hero.glb` committed runtime assets
- `tools/miniatures/package_glb.mjs` packaging helper
- Sync workflow documented in `docs/asset-sync-workflow.md`

### 3.6 Arena / miniature visuals (game tip only)

From `assets/miniatures` through `baseline/codex-arena-v1` (`81a7271`) plus setup commit `0a9cdac`:

- Load axe (Team A) and sword+shield (Team B) GLBs
- Auto-face nearest rival + SelectionPanel rotate/reset (±15°)
- Original-arena **stone top** textures on a **7-hex test cluster** (not full radius yet)
- Beveled flat-top hex geometry with dedicated quiet edge UVs/materials (`stone_edge_quiet.png`)
- Mid-warm lighting / ACES exposure tuned against approved look
- Miniatures seated on base rim / flush above stone tile tops (`STONE_TILE_TOP_Y + 0.05`)
- Temporary spawns moved onto the 7-hex cluster (`q: ±1`) for visual evaluation
- Diagnostic: `?stoneUnlit=1`, `?cam=close`

### 3.7 Process / tooling

- `AGENTS.md` Cursor ↔ Codex ownership contract
- Tightened `.gitignore` (secrets, scratch, canvases, source-models)
- Cloud GitHub R/W verified (`test/cloud-github-sync`)

---

## 4. Current combat mechanics and design decisions

### Confirmed design

1. **Offensive dice deal HP damage** from face tables; blue/green faces do **not** add conventional weapon damage.
2. **Armor absorbs**; it does not cancel hits. Lock protects results from cancel/forced-reroll, not from armor.
3. **Crit** currently deals **1 damage** and is flagged; dedicated crit effects deferred.
4. **Default red table is E** (swingy / powerful). C and D remain playtest options.
5. **Gold armor default is A** (`doubleHeavy`); B (`singleHeavy`) is the alternate.
6. **Playtest pool overrides weapon dice** when any offensive count > 0; else weapon pool (`Test Heavy` = 3 red).
7. **Default live playtest counts:** 3 red, 0 other colors (abilities/armor off until toggled).
8. **1v1 roster:** Marcus (Team A) vs Cassius (Team B), both `test-heavy`.
9. **Melee range:** exactly 1 hex.
10. **Stamina costs (data only for some):** sprint 1, powerAttack 2, dodge 3 — reactions not fully implemented in match intents.
11. **Rule of One** attribute-wound helpers remain in `wounds.ts` for a possible future defense/wound layer; **live damage currently uses HP**, not attribute sacrifice.
12. Green/blue ability configs are intentionally temporary knobs in `src/data/playtest.ts`.

### Intentionally unfinished in live combat

`resolveWeaponAttack` still records crit/precision counts but does **not**:

- Roll or apply armor dice
- Run green/blue ability sessions
- Resolve Kick displacement / collision
- Apply Special / Instinct effects
- Spend stamina for power attacks / reactions

Those systems exist for the **Power Dice Box** sandbox and unit tests.

---

## 5. Current arena and visual development

### Authoritative art

- Reference: `public/models/arena/original/references/original_arena.png`
- Ten extracted top maps under `public/models/arena/original/stone_top/`
- Do **not** regenerate, recolor, sharpen, or invent new crack art for tops
- Edge: `stone_edge_quiet.png` (averaged; no top-face cracks projected onto bevels)

### Current visual mode

- Full gameplay hex radius remains **4** mathematically
- **Only the 7-hex `STONE_TEST_CLUSTER`** receives stone-top beveled tiles
- Outside that cluster the board still uses the simpler non-stone treatment as implemented on the tip
- Spawns temporarily on cluster for base/lighting evaluation — restore outer spawns (`±3`) when rolling out full board
- HealthDial intentionally omitted on tip so sculpted bases stay readable
- Walls, banners, sand ring, post-FX: **not started** (Codex future)

### Ownership (from `AGENTS.md`)

| Agent | Branch | Focus |
|-------|--------|--------|
| Cursor | `cursor/combat-d8-overhaul-a424` | Rules, UI, dice, combat hooks |
| Codex | `codex/arena-visuals` | HexBoard, bevel geom, stone assignment, arena lighting/textures/props |
| Local asset agent | `assets/miniatures` | Optimize/write `public/models/**` only |

Shared negotiation points: `GladiatorMesh` grounding Y, `ArenaScene` lighting, `ARENA_CONFIG` size.

---

## 6. Outstanding tasks / unfinished work

Priority is approximate; Spencer’s taste/screenshots gate visual rollout.

1. **Wire ability + armor resolution into live match attacks** (reuse engines already in rules / PowerDiceBox).
2. **Kick resolution on the board** (push after attack, wall/gladiator collision damage once).
3. **Active defenses** (real Block / Heavy Block / Parry) — currently placeholders Precision can disable.
4. **Crit / Special / Instinct design** — placeholders only.
5. **Stamina spend paths** in intents (power attack, dodge, sprint) beyond Commit in the dice box.
6. **Expand stone tops from 7-hex test → full arena** after Spencer approval; then restore outer spawns.
7. **Merge game tip → `main`** when ready for a published baseline (currently `main` is visually behind).
8. **Reconcile HealthDial vs sculpted bases** (reinstate dial elsewhere, UI-only HP, or new base treatment).
9. **Dice tray event typing** still centers on red/blue symbols in places — extend for black/green/armor combat events if needed.
10. **Codex next visuals:** walls, décor, sand ring, post FX — new files under scene + `public/models`, keep 7-tile gate.
11. **Weapon / gladiator identity:** only `test-heavy`; attributes (red/black/blue) still partly legacy relative to dice pools.
12. **Clean up** `test/cloud-github-sync` when no longer needed.
13. Keep Cursor/Codex tips from drifting; integrate via PR with path ownership rules.

---

## 7. Known bugs and technical limitations

| Issue | Notes |
|-------|--------|
| Split brain: `main` vs game tip | Checking out `main` shows capsules + HealthDial + flat/sand history; tip shows GLBs + stone test. Always clarify which branch. |
| Live combat ≠ dice box | Abilities/armor work in sandbox/tests but not in arena attack intent. |
| Kick / collision hooks pending | Plans are logged; no hex mutation yet. |
| Precision stacking undecided | Explicitly noted in ability log text. |
| Initiative uses blue **d6**, combat blue uses **D8 finesse** | Two different “blue” systems by design for now. |
| DiceTrayEvent colors typed narrowly | `'red' \| 'blue'` in combat events while pools support more colors. |
| Cloud agents historically lacked push creds | Docs still warn; **this environment now has working write access** (verified). |
| No remote tag previously for baseline | Addressed in this handoff (`baseline/codex-arena-v1`). |
| Large binaries in git | Theme MP3 ~7.5 MB; each hero GLB ~3.3 MB; arena reference PNG ~3.9 MB. Clone/bundle is sizable. |
| `source-models/` not in git | Local-only; cloud cannot optimize from Tripo originals. |
| Procedural sandy-floor experiments | Several commits then reverted toward stone path; don’t revive sandy procedural look without ask. |
| Lighting is fragile | Mid exposure ~1.20; do not “improve” without screenshot review vs reference. |

---

## 8. Important architectural decisions

1. **Pure rules engine** — `src/rules` has no React/Three imports; UI applies intents.
2. **Intent-driven state** — `applyIntent` is the mutation gateway for match flow.
3. **Data-driven dice** — face tables in `src/data/dice.ts`; 3D is presentation of `faceIndex` / symbols.
4. **Playtest knobs over hardcoding** — pool counts and table IDs live in `PlaytestSettings`.
5. **Assets via Git branches**, not chat uploads — local Desktop agent → `assets/miniatures` → cloud merge.
6. **Path ownership** for parallel Cursor/Codex agents — see `AGENTS.md`.
7. **No force-push** to `main`, game tip, or Codex branch; don’t rewrite baseline tag.
8. **Seven-tile stone gate** before full-board texture rollout.
9. **HP playtest layer** currently supersedes attribute-wound combat for damage application.
10. **Team → model mapping** (not weaponId): A=axe, B=sword-shield, while both still share `test-heavy` mechanically.

---

## 9. Decisions discussed / designed but not fully implemented

Captured from code comments, playtest configs, README, and `AGENTS.md`:

| Decision / intent | Status |
|-------------------|--------|
| Opposed defense / active Block·Heavy Block·Parry | Placeholder IDs only |
| Crit special effects beyond 1 dmg + flag | Deferred |
| Kick push + collision on arena | Planned in blue session; not applied to positions |
| Instinct → personal gladiator abilities | Placeholder |
| Special → weapon abilities | Placeholder |
| Armor dice in live attacks | Engine ready; match path skips |
| Stamina reactions (dodge etc.) | Costs defined; intents incomplete |
| Sprint costing stamina / extending move | Mentioned; not wired |
| Precision stacking rules | Explicitly undecided |
| Full-board original stone tops | Waiting on 7-hex approval |
| Restore outer 1v1 spawns after stone rollout | Spawns temporarily on cluster |
| Reintroduce HealthDial with sculpted bases | Hidden on tip |
| Walls / banners / sand ring / post FX | Codex backlog |
| Merge combat tip to `main` | Pending |
| Attribute Rule-of-One wound economy as primary damage | Legacy helpers retained; HP used instead |
| Multi-gladiator teams beyond 1v1 | Architecture partly ready; content is 1v1 |

---

## 10. How to run and test

### Setup

```bash
git fetch origin
git checkout cursor/combat-d8-overhaul-a424   # or this handoff branch
npm install
```

### Dev server

```bash
npm run dev
```

Open the Vite URL (default `http://localhost:5173`).

Useful query flags on the game tip:

- `?stoneUnlit=1` — base-color stone verification
- `?cam=close` — tight camera on the test cluster

### Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite dev server |
| `npm test` | Vitest unit tests |
| `npm run build` | `tsc -b` + production build |
| `npm run lint` | oxlint |
| `npm run preview` | Preview production build |

### What to click-test

1. Roll initiative → choose who acts first → activate → move on highlighted hexes → attack adjacent foe.
2. Playtest panel: change red table C/D/E; add black/blue/green/armor counts.
3. Power Dice Box: toss pool; exercise Reroll/Lock/Commit/Wild and Recover/Precision/Kick/Sand.
4. Selection panel rotate controls (tip only) while comparing miniature grounding on stone.
5. Music toggle (needs a user gesture).

### Pulling newest miniatures later

```bash
git fetch origin
git merge origin/assets/miniatures
# or path-limited checkout of public/models
```

---

## 11. Suggested first steps for the receiving agent

1. Checkout `cursor/combat-d8-overhaul-a424` @ `0a9cdac` (or newer tip after this handoff merges).
2. Confirm `baseline/codex-arena-v1` → `81a7271`.
3. Read `AGENTS.md` and `docs/asset-sync-workflow.md`.
4. Run `npm test` and `npm run dev`; screenshot 7-hex stone + miniatures before changing lighting/geometry.
5. Prefer gameplay work on Cursor branch; leave Codex-owned visual paths alone unless asked.
6. Do not force-push shared branches; do not modify `source-models` in cloud.

---

## 12. Git bundle

An offline bundle of **all local refs** (branches + baseline tag + handoff commit) is provided alongside this handoff:

- Artifact path (this Cloud VM): [`/opt/cursor/artifacts/gladiator-arena-handoff.bundle`](/opt/cursor/artifacts/gladiator-arena-handoff.bundle) (~26 MB)
- Bundle includes all local heads, remotes tips known at creation, `HEAD`, and tag `baseline/codex-arena-v1`
- **Not** committed into the GitHub tree (binary size); download from the agent artifacts

Restore example:

```bash
git clone gladiator-arena-handoff.bundle Gladiator-Arena-handoff
cd Gladiator-Arena-handoff
git checkout cursor/combat-d8-overhaul-a424
# optional: add GitHub remote and fetch newer commits
git remote add origin https://github.com/spncr88-eng/Gladiator-Arena.git
git fetch origin
```

**GitHub sync status at handoff:** every gameplay/visual branch tip listed in §2 was already on GitHub. Items delivered by this handoff push:

- Annotated tag `baseline/codex-arena-v1` → `81a7271`
- `DEVELOPMENT_HANDOFF.md` on `cursor/development-handoff-06ae` (based on `0a9cdac`)
- Offline bundle at `/opt/cursor/artifacts/gladiator-arena-handoff.bundle`

The credential probe branch `test/cloud-github-sync` is on GitHub and is not required for gameplay.

---

## 13. Key file map

```
AGENTS.md                     Parallel agent ownership
DEVELOPMENT_HANDOFF.md        This document
README.md                     Quickstart (slightly stale vs tip visuals)
docs/asset-sync-workflow.md   Local↔cloud asset git sync
src/data/                     Arena, dice tables, roster, stamina, playtest knobs
src/rules/                    Pure match/combat/ability engines + tests
src/app/ui/                   HUD, PlaytestPanel, PowerDiceBox, SelectionPanel
src/app/dice/                 3D dice tray / materials / glyphs
src/app/scene/                Arena R3F scene, hex board, gladiator mesh, health dial
public/models/gladiators/     Runtime hero.glb
public/models/arena/original/ Approved stone pack + references
tools/miniatures/             Optimize/package scripts
```

---

*End of handoff. Prefer preserving gameplay, preserving approved art, narrow diffs, and screenshot review before expanding the stone board.*
