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
| `cursor/combat-d8-overhaul-a424` (or future `main`) | Cloud / game agents | `src/`, rules, UI, dice |
| **`assets/miniatures`** | **Local asset agent only** | Prefer only `public/models/**`, `tools/miniatures/**`, docs |

### Rules

1. Local asset agent **always** branches from latest `main` (or the agreed game branch) → `assets/miniatures`.
2. Local agent **must not** edit `src/` gameplay unless asked — assets only.
3. Cloud game agents merge `assets/miniatures` when they need new models (or rebase game branch onto it).
4. If both touch the same day: merge is cheap because paths rarely overlap.
5. Never force-push `assets/miniatures` if a cloud agent has already pulled it; prefer new commits.

## Repository URL

**Not configured yet on this Cloud VM** (`git remote` is empty).

Spencer (or local agent) must create a GitHub repo and add it as `origin`, then both sides use the same URL.

Suggested repo name: `gladiator-arena` (private).

After remote exists, document it here:

```
origin: <PASTE_GITHUB_HTTPS_OR_SSH_URL>
default game branch: cursor/combat-d8-overhaul-a424  (until main is published)
asset branch: assets/miniatures
```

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
