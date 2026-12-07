/**
 * Stable chrome ID map for Gameplay ↔ UI Studio.
 *
 * Gameplay mounts presentation by ID (or imports the named export).
 * UI Studio owns the approved props-only components under this folder.
 * Behavior adapters (e.g. DeployConfirmChrome) stay in Gameplay ownership —
 * they consume props-only chrome, they are not chrome themselves.
 */
import { GameActionPanel, type GameActionButton } from './GameActionPanel'

export const ChromeId = {
  /** Bottom-center Roman action panel (deploy / move / attack / ready…). */
  GameActionPanel: 'game-action-panel',
  /**
   * Deploy confirmation *role* — Gameplay wires GameActionPanel for this.
   * Not a separate visual component; documented for placeholder planning.
   */
  DeployConfirm: 'deploy-confirm',
} as const

export type ChromeId = (typeof ChromeId)[keyof typeof ChromeId]

export type ChromeMount = 'approved' | 'placeholder'

type GameActionPanelComponent = typeof GameActionPanel

/** Props-only presentation registry (shippable chrome). */
export const approvedChrome = {
  [ChromeId.GameActionPanel]: GameActionPanel,
} as const satisfies Record<typeof ChromeId.GameActionPanel, GameActionPanelComponent>

/**
 * Placeholder mounts — same component during foundation.
 * Gameplay may temporarily swap stubs here without blocking on polish.
 */
export const placeholderChrome = {
  [ChromeId.GameActionPanel]: GameActionPanel,
} as const satisfies Record<typeof ChromeId.GameActionPanel, GameActionPanelComponent>

export function resolveChrome(
  id: typeof ChromeId.GameActionPanel,
  mount: ChromeMount = 'approved',
): GameActionPanelComponent {
  return mount === 'placeholder' ? placeholderChrome[id] : approvedChrome[id]
}

/** Studio / docs catalog entry. */
export type ChromeCatalogEntry = {
  id: ChromeId
  label: string
  kind: 'presentation' | 'gameplay-adapter'
  /** Import path Gameplay should prefer. */
  importHint: string
  notes: string
}

export const CHROME_CATALOG: readonly ChromeCatalogEntry[] = [
  {
    id: ChromeId.GameActionPanel,
    label: 'Game action panel',
    kind: 'presentation',
    importHint: "import { GameActionPanel, resolveChrome, ChromeId } from '../ui/gameChrome'",
    notes: 'Props-only. Prefer resolveChrome(ChromeId.GameActionPanel) when swapping placeholder ↔ approved.',
  },
  {
    id: ChromeId.DeployConfirm,
    label: 'Deploy confirm',
    kind: 'gameplay-adapter',
    importHint: "import { DeployConfirmChrome } from '../ui/gameChrome'",
    notes:
      'Gameplay adapter: owns rules/intents and feeds GameActionPanel. Visual chrome ID is game-action-panel.',
  },
] as const

export type { GameActionButton }
