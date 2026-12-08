import { useCallback, useState, type ReactNode } from 'react'
import {
  SelectionPanelChromeContext,
  readSelectionPanelCollapsed,
  useSelectionPanelChrome,
  writeSelectionPanelCollapsed,
} from './selectionPanelChromeContext'
import './selectionPanelChrome.css'

export function SelectionPanelChromeProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(readSelectionPanelCollapsed)
  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      writeSelectionPanelCollapsed(next)
      return next
    })
  }, [])
  return (
    <SelectionPanelChromeContext.Provider value={{ collapsed, toggle }}>
      {children}
    </SelectionPanelChromeContext.Provider>
  )
}

/** Sits with the fighter controls. Hides the selection panel without clearing selection. */
export function CollapseSelectionPanelButton({ className }: { className?: string }) {
  const { toggle } = useSelectionPanelChrome()
  return (
    <button
      type="button"
      className={className ? `selection-panel-collapse ${className}` : 'selection-panel-collapse'}
      aria-expanded={true}
      aria-controls="fighter-controls"
      onClick={toggle}
    >
      Collapse panel
    </button>
  )
}

/** Stays on screen after the fighter panel collapses so it can be brought back. */
export function ShowSelectionPanelButton({ visible }: { visible: boolean }) {
  const { collapsed, toggle } = useSelectionPanelChrome()
  if (!collapsed || !visible) return null
  return (
    <button
      type="button"
      className="selection-panel-show"
      aria-expanded={false}
      aria-controls="fighter-controls"
      onClick={toggle}
    >
      Show panel
    </button>
  )
}
