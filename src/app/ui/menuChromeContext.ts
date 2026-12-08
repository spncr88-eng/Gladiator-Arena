import { createContext, useContext } from 'react'

export const MENU_COLLAPSED_KEY = 'gladiator-arena-menu-collapsed'

export type MenuChromeValue = {
  collapsed: boolean
  toggle: () => void
}

export const MenuChromeContext = createContext<MenuChromeValue | null>(null)

export function readMenuCollapsed(): boolean {
  try {
    return sessionStorage.getItem(MENU_COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export function writeMenuCollapsed(collapsed: boolean) {
  try {
    sessionStorage.setItem(MENU_COLLAPSED_KEY, collapsed ? '1' : '0')
  } catch {
    /* Private mode can block storage; the button still works for this view. */
  }
}

export function useMenuChrome(): MenuChromeValue {
  const value = useContext(MenuChromeContext)
  if (!value) return { collapsed: false, toggle: () => {} }
  return value
}
