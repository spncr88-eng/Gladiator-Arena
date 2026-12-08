import { createContext, useContext } from 'react'

export const SIDE_COL_COLLAPSED_KEY = 'gladiator-arena-side-col-collapsed'
/** Older key from the fighter-only collapse; still honored so one tab refresh keeps preference. */
export const LEGACY_SELECTION_PANEL_COLLAPSED_KEY = 'gladiator-arena-selection-panel-collapsed'

export type SideColChromeValue = {
  collapsed: boolean
  toggle: () => void
}

export const SideColChromeContext = createContext<SideColChromeValue | null>(null)

export function readSideColCollapsed(): boolean {
  try {
    const current = sessionStorage.getItem(SIDE_COL_COLLAPSED_KEY)
    if (current === '1' || current === '0') return current === '1'
    return sessionStorage.getItem(LEGACY_SELECTION_PANEL_COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export function writeSideColCollapsed(collapsed: boolean) {
  try {
    sessionStorage.setItem(SIDE_COL_COLLAPSED_KEY, collapsed ? '1' : '0')
  } catch {
    /* Private mode can block storage; the button still works for this view. */
  }
}

export function useSideColChrome(): SideColChromeValue {
  const value = useContext(SideColChromeContext)
  if (!value) return { collapsed: false, toggle: () => {} }
  return value
}
