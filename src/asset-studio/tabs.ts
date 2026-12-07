export type StudioTabId = 'miniatures' | 'ui'

export type StudioTab = {
  id: StudioTabId
  label: string
}

/** Generic Asset Studio tabs — not game-specific. */
export const STUDIO_TABS: readonly StudioTab[] = [
  { id: 'miniatures', label: 'Miniatures' },
  { id: 'ui', label: 'UI' },
] as const

export const DEFAULT_STUDIO_TAB: StudioTabId = 'miniatures'

export function parseStudioTab(value: string | null | undefined): StudioTabId {
  if (value === 'ui' || value === 'miniatures') return value
  return DEFAULT_STUDIO_TAB
}
