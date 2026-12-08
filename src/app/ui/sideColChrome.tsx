import { useCallback, useState, type ReactNode } from 'react'
import {
  SideColChromeContext,
  readSideColCollapsed,
  useSideColChrome,
  writeSideColCollapsed,
} from './sideColChromeContext'
import './sideColChrome.css'

export function SideColChromeProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(readSideColCollapsed)
  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      writeSideColCollapsed(next)
      return next
    })
  }, [])
  return (
    <SideColChromeContext.Provider value={{ collapsed, toggle }}>
      {children}
    </SideColChromeContext.Provider>
  )
}

/** Sits at the top of the right column. Hides the whole sidebar. */
export function CollapseSideColButton({ className }: { className?: string }) {
  const { toggle } = useSideColChrome()
  return (
    <button
      type="button"
      className={className ? `side-col-collapse ${className}` : 'side-col-collapse'}
      aria-expanded={true}
      aria-controls="side-col"
      onClick={toggle}
    >
      Collapse panel
    </button>
  )
}

/** Stays on screen after the right column collapses so it can be brought back. */
export function ShowSideColButton({ visible }: { visible: boolean }) {
  const { collapsed, toggle } = useSideColChrome()
  if (!collapsed || !visible) return null
  return (
    <button
      type="button"
      className="side-col-show"
      aria-expanded={false}
      aria-controls="side-col"
      onClick={toggle}
    >
      Show panel
    </button>
  )
}
