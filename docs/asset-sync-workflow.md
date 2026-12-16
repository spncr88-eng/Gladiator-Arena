# 3D asset sync — local optimize helpers ↔ game tip

## Card artwork workflow (current)

Follow [card-rendering.md](card-rendering.md). Asset Studio exports original high-resolution PNGs and v2 rendering metadata; the game consumes them through the shared card renderer. Review in Master before daily-game promotion. Card faces are unlit digital artwork on separately lit physical bodies, including backs and all future categories. No generated 3D replacement for printed artwork.


**Current daily tip:** branch `local/play` on `C:\GameDevelopment\Gladiator-Arena` (http://127.0.0.1:5174). Cursor and Codex are interchangeable agents — see root [`AGENTS.md`](../AGENTS.md). The branch ownership table below is **historical** packaging guidance; do not open parallel visual/gameplay tips for ordinary work.

## Problem

Cloud agents cannot read `C:\Users\…`. Large Tripo sources stay local. We sync **finished** runtime assets through **GitHub**, and agents implement them **in the running game** (scene code + materials), not as orphan files left for someone else to wire.

## Folder map

| Path | Who writes | In git? | Purpose |
|------|------------|---------|---------|
| `source-models/` | Local helper / Spencer | **No** (gitignored except README) | 100MB+ Tripo originals |
| `public/models/gladiators/<slug>/hero.glb` | Any agent (or local optimize → then integrate) | **Yes** | Browser-ready miniature |
| `public/models/weapons/` | Any agent on the feature | Yes | Weapons / attachments |
| `public/models/props/` | Any agent on the feature | Yes | Terrain / décor |
| `public/models/arena/` | Any agent on the feature | Yes | Floor/wall/stone art |
| `tools/miniatures/` | Agents + local helpers | Yes | Optimize/package scripts |
| `src/app/scene/**` | Presentation + shared interaction/hex contracts | Yes | Load, ground, light, and present models; preserve hit-testing and input semantics |

## Branches (historical — prefer `local/play` today)

| Branch | Historical role | Touches |
|--------|--------|---------|
| `local/play` | **Current shared tip** | Everyday game |
| `cursor/combat-d8-overhaul-a424` | Older gameplay tip | Historical |
| `codex/arena-visuals` | Older visual tip | Historical |
| `assets/miniatures` | Optional local optimize drops | Prefer `public/models/**`, `tools/miniatures/**` only |

See root **`AGENTS.md`** for the current shared charter.

### Rules

1. Prefer shipping runtime models on **`local/play`** (or a Spencer-named topic branch) **with** the scene/rendering changes that use them.
2. If a local Desktop helper optimizes heavy GLBs, it may land on `assets/miniatures`; the agent integrating the feature merges and implements load/ground/light in `src/app/scene/**`.
3. Local helpers **must not** edit gameplay rules (`src/rules/**`) unless asked.
4. Never force-push shared branches. Synchronize published history with merges; rebase only unpublished local commits that no peer depends on.
5. For daily work, GitHub `backup/local-play` is the backup tip after Spencer says save it. Confirm remotes after any requested push.

## Repository URL

```
origin: https://github.com/spncr88-eng/Gladiator-Arena.git
shared game tip: local/play
backup tip: backup/local-play
optional optimize drop branch: assets/miniatures
```

## Local optimize helper (Desktop)

1. Open the daily checkout (`local/play`) unless Spencer names another branch.
2. Copy Tripo GLBs into `source-models/` (local disk only).
3. Optimize → write under `public/models/…`.
4. Implement load/ground/light in `src/app/scene/**` in the same feature when possible.
5. When Spencer says save it, commit the feature paths and use the normal backup ritual.

If a helper must drop models on `assets/miniatures` first, say so and merge those files into `local/play` before treating them as live.

## Integrate on the daily tip

Keep runtime assets and their scene implementation together. Preview at http://127.0.0.1:5174. Do not invent a second agent-owned tip for ordinary model work.
