import { createContext, useContext } from 'react'

export const SELECTION_PANEL_COLLAPSED_KEY = 'gladiator-arena-selection-panel-collapsed'

export type SelectionPanelChromeValue = {
  collapsed: boolean
  toggle: () => void
}

export const SelectionPanelChromeContext = createContext<SelectionPanelChromeValue | null>(null)

export function readSelectionPanelCollapsed(): boolean {
  try {
    return sessionStorage.getItem(SELECTION_PANEL_COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export function writeSelectionPanelCollapsed(collapsed: boolean) {
  try {
    sessionStorage.setItem(SELECTION_PANEL_COLLAPSED_KEY, collapsed ? '1' : '0')
  } catch {
    /* Private mode can block storage; the button still works for this view. */
  }
}

export function useSelectionPanelChrome(): SelectionPanelChromeValue {
  const value = useContext(SelectionPanelChromeContext)
  if (!value) return { collapsed: false, toggle: () => {} }
  return value
}
