# 3D asset sync — local optimize helpers ↔ Codex / Cursor

## Problem

Cloud agents cannot read `C:\Users\…`. Large Tripo sources stay local. We sync **finished** runtime assets through **GitHub**, and Codex implements them **in the running game** (scene code + materials), not as orphan files for Cursor to wire.

## Folder map

| Path | Who writes | In git? | Purpose |
|------|------------|---------|---------|
| `source-models/` | Local helper / Spencer | **No** (gitignored except README) | 100MB+ Tripo originals |
| `public/models/gladiators/<slug>/hero.glb` | Codex (or local optimize → Codex integrates) | **Yes** | Browser-ready miniature |
| `public/models/weapons/` | Codex | Yes | Weapons / attachments |
| `public/models/props/` | Codex | Yes | Terrain / décor |
| `public/models/arena/` | Codex | Yes | Floor/wall/stone art |
| `tools/miniatures/` | Codex + local helpers | Yes | Optimize/package scripts |
| `src/app/scene/**` | Codex presentation; shared interaction/hex contracts | Yes | Load, ground, light, and present models; preserve Cursor-owned input semantics |

## Branches (avoid stepping on each other)

| Branch | Owner | Touches |
|--------|--------|---------|
| `cursor/combat-d8-overhaul-a424` | **Cursor** — gameplay; also **shared integration tip** | `src/rules`, UI, dice behavior; receives visual PRs |
| **`codex/arena-visuals`** | **Codex** — visual lead | `src/app/scene/**`, `public/models/**`, visual tooling |
| **`assets/miniatures`** | Optional local optimize drops | Prefer `public/models/**`, `tools/miniatures/**` only |

See root **`AGENTS.md`** for the permanent Cursor ↔ Codex charter.

### Rules

1. Prefer shipping runtime models on **`codex/arena-visuals`** (or a Codex topic branch) **with** the scene/rendering changes that use them.
2. If a local Desktop helper optimizes heavy GLBs, it may push to `assets/miniatures`; Codex then merges/implements — Cursor should not be the default “wire the GLB” owner.
3. Local helpers **must not** edit gameplay rules (`src/rules/**`) unless asked.
4. Never force-push shared branches. Synchronize published history with merges; rebase only unpublished local commits that no peer depends on.
5. GitHub is the single source of truth. Cursor Cloud has verified read/write; Codex should also push/pull via GitHub and confirm remotes after push.

## Repository URL

```
origin: https://github.com/spncr88-eng/Gladiator-Arena.git
shared game tip: cursor/combat-d8-overhaul-a424
Codex visual tip: codex/arena-visuals
optional optimize drop branch: assets/miniatures
```

## Local optimize helper (Desktop)

1. Open a clone of Gladiator Arena.
2. Copy Tripo GLBs into `source-models/` (local disk only).
3. Checkout `assets/miniatures` (or hand files to Codex on `codex/arena-visuals`).
4. Optimize → write under `public/models/…`.
5. `git add public/models tools/miniatures` → commit → `git push`.
6. Tell Codex the branch/SHA so they can merge and implement in `src/app/scene`.

## Codex pull / implement

```bash
git fetch origin
git checkout codex/arena-visuals
git pull --ff-only origin codex/arena-visuals
git merge origin/cursor/combat-d8-overhaul-a424
git merge origin/assets/miniatures   # if models landed there
# implement/load in GladiatorMesh / HexBoard / décor scenes
npm run dev   # verify in the actual game client
git push origin codex/arena-visuals
# PR into cursor/combat-d8-overhaul-a424 when ready
```

## Cursor pull (gameplay tip)

Cursor reviews the visual PR into the shared tip. Keep runtime assets and their implementation together. Coordinate any temporary asset-only import with Codex; avoid copying the entire models directory over newer assets.

```bash
git fetch origin
# after review, integrate without rewriting either agent's commits:
git merge origin/codex/arena-visuals
```
