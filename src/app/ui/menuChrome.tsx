import { useCallback, useState, type ReactNode } from 'react'
import {
  MenuChromeContext,
  readMenuCollapsed,
  useMenuChrome,
  writeMenuCollapsed,
} from './menuChromeContext'
import './menuChrome.css'

export function MenuChromeProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(readMenuCollapsed)
  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      writeMenuCollapsed(next)
      return next
    })
  }, [])
  return <MenuChromeContext.Provider value={{ collapsed, toggle }}>{children}</MenuChromeContext.Provider>
}

/** Sits in each page header. Hides that header and the online strip together. */
export function HideMenuButton({ className }: { className?: string }) {
  const { toggle } = useMenuChrome()
  return (
    <button
      type="button"
      className={className ? `menu-chrome-hide ${className}` : 'menu-chrome-hide'}
      aria-expanded={true}
      aria-controls="match-menu match-menu-online"
      onClick={toggle}
    >
      Hide menu
    </button>
  )
}

/** Stays on screen after the menus collapse so they can be brought back. */
export function ShowMenuButton() {
  const { collapsed, toggle } = useMenuChrome()
  if (!collapsed) return null
  return (
    <button
      type="button"
      className="menu-chrome-show"
      aria-expanded={false}
      aria-controls="match-menu match-menu-online"
      onClick={toggle}
    >
      Show menu
    </button>
  )
}
