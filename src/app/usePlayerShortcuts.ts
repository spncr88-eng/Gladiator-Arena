import { useEffect } from 'react'

/** Shared by the draft and tabletop. Switching seats never advances a turn. */
export function usePlayerShortcuts(enabled: boolean, onSelect: (index: number) => void) {
  useEffect(() => {
    if (!enabled) return
    const down = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, [role="textbox"], [role="dialog"]'))) return
      const index = event.key === '1' ? 0 : event.key === '2' ? 1 : -1
      if (index < 0) return
      event.preventDefault()
      onSelect(index)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [enabled, onSelect])
}
