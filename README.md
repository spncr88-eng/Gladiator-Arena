> Current destination: **[Master Design Lab](http://127.0.0.1:5200/master-design-lab.html)**. See [MASTER-DESIGN-LAB.md](MASTER-DESIGN-LAB.md) for startup and current selections. Earlier setup notes below are historical.

# Gladiator Arena

Browser digital tabletop prototype: 3D hex arena, pure TypeScript rules engine, React + React Three Fiber presentation.

## Current playtest build

**1v1** red power-dice experiment (Armada-inspired):

- Custom **8-sided red dice** (blank / hit / double / crit) — Option **C** or **D** in Playtest panel
- Weapon pool: **Test Heavy** rolls 1–5 red dice (default 3) → damage to **HP** (max 6)
- Initiative still uses blue d6; arena / movement / turns unchanged
- No opposed defense, crit effects, or stamina reactions yet

## Setup

```bash
npm install
```

## Run

```bash
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

## Scripts

| Command        | Purpose              |
|----------------|----------------------|
| `npm run dev`  | Local dev server     |
| `npm run build`| Typecheck + production build |
| `npm test`     | Vitest unit tests    |

## Layout

```
src/data/                 Gladiator defs, stamina, arena layout
src/rules/                Pure state (no React / Three)
src/app/ui/               React panels
src/app/scene/            R3F canvas, hexes, placeholders
source-models/            High-res Tripo GLBs (local only, gitignored)
public/models/gladiators/ Browser-ready optimized heroes
tools/miniatures/         Optimize scripts (local asset agent)
docs/asset-sync-workflow.md
```

Local Desktop agent pushes optimized assets on branch `assets/miniatures`. Cloud agents pull that branch — see `docs/asset-sync-workflow.md`.
