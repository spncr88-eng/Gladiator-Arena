# Local asset agent ↔ Cloud game agents

## Problem

Cloud agents cannot read `C:\Users\…`. Local Desktop agents can. We sync **finished** runtime assets through **Git**, not chat uploads.

## Folder map

| Path | Who writes | In git? | Purpose |
|------|------------|---------|---------|
| `source-models/` | Local agent / you | **No** (gitignored except README) | 100MB+ Tripo originals |
| `public/models/gladiators/<slug>/hero.glb` | Local agent | **Yes** | Browser-ready miniature |
| `public/models/weapons/` | Local agent | Yes | Optional separate weapons |
| `public/models/props/` | Local agent | Yes | Terrain / décor |
| `tools/miniatures/` | Either | Yes | Optimize scripts |

## Branches (avoid stepping on game work)

| Branch | Owner | Touches |
|--------|--------|---------|
| `cursor/combat-d8-overhaul-a424` (or future `main`) | **Cursor** — gameplay | `src/rules`, UI, dice, combat |
| **`codex/arena-visuals`** | **Codex** — arena graphics | `src/app/scene` visuals, `public/models/arena/**` |
| **`assets/miniatures`** | **Local asset agent only** | Prefer only `public/models/**`, `tools/miniatures/**`, docs |

See root **`AGENTS.md`** for parallel Cursor + Codex ownership, worktrees, and PR integration.

### Rules

1. Local asset agent **always** branches from latest `main` (or the agreed game branch) → `assets/miniatures`.
2. Local agent **must not** edit `src/` gameplay unless asked — assets only.
3. Cloud game agents merge `assets/miniatures` when they need new models (or rebase game branch onto it).
4. If both touch the same day: merge is cheap because paths rarely overlap.
5. Never force-push `assets/miniatures` if a cloud agent has already pulled it; prefer new commits.

## Repository URL

```
origin: https://github.com/spncr88-eng/Gladiator-Arena.git
default game branch: main
game work also continues on: cursor/combat-d8-overhaul-a424
asset branch: assets/miniatures
```

Cloud agents may not have GitHub credentials. First push is done from Spencer’s PC / local Desktop agent (GitHub Desktop, `gh`, or Cursor local git).

## Local agent setup (Desktop Cursor)

1. Create GitHub repo (empty or push this project once).
2. Open folder that contains this git repo (clone of Gladiator Arena).
3. Copy Tripo GLBs into `source-models/` (local disk).
4. Checkout `assets/miniatures` (create if needed).
5. Optimize → write under `public/models/…`.
6. `git add public/models tools/miniatures` → commit → `git push -u origin assets/miniatures`.

## Cloud agent pull

```bash
git fetch origin
git merge origin/assets/miniatures
# or: git checkout origin/assets/miniatures -- public/models
```

Then load `public/models/gladiators/<slug>/hero.glb` in `GladiatorMesh`.
