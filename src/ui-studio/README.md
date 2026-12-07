# UI Studio (foundation)

Studio-only gallery / playground. **No rules or game imports.**

## Layout

| Path | Role |
| --- | --- |
| `src/asset-studio/` | Generic Asset Studio shell (tabs + collection picker) |
| `src/ui-studio/` | UI tab scaffold (gallery, token sheet, samples) |
| `src/ui-studio/collections/<id>/tokens.css` | Theme tokens per game collection |
| `src/app/ui/gameChrome/` | Shippable props-only chrome + stable ID registry |
| `public/ui/` | Optional static icons / textures |

## Entry

- `/asset-studio.html` — Asset Studio (`?tab=miniatures|ui&collection=gladiator-arena`)
- `/miniatures.html` — redirects to Miniatures tab (legacy URL)

## Gameplay mount contract

Stable IDs live in `src/app/ui/gameChrome/registry.ts`.

```ts
import { ChromeId, resolveChrome } from '../ui/gameChrome'

// Prefer resolve when swapping placeholder ↔ approved:
const Panel = resolveChrome(ChromeId.GameActionPanel, 'approved')

// Or import the named presentation component directly:
import { GameActionPanel } from '../ui/gameChrome'

// Behavior adapters (intents / rules) stay in Gameplay:
import { DeployConfirmChrome } from '../ui/gameChrome'
```

- **Presentation** (`game-action-panel`): props-only; owned by UI Studio.
- **Gameplay adapter** (`deploy-confirm`): wires rules → `GameActionPanel`; owned by Gameplay.

During foundation, placeholder and approved resolve to the same component. Gameplay must not block on polish.
