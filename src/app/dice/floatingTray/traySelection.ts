import { useSyncExternalStore } from 'react'
import { requestedTrayVisual, type FloatingTrayVisual } from './tripoTrayVisual'

const changeEvent = 'tray-model-change'

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    window.removeEventListener(changeEvent, onChange)
    window.removeEventListener('popstate', onChange)
  }
}

const currentTray = () => requestedTrayVisual(window.location.search)

export function useTraySelection() {
  return useSyncExternalStore(subscribe, currentTray, () => 'wooden' as const)
}

export function selectTray(visual: FloatingTrayVisual) {
  const url = new URL(window.location.href)
  if (visual === 'wooden') url.searchParams.delete('tray')
  else url.searchParams.set('tray', visual)
  window.history.replaceState(window.history.state, '', url)
  window.dispatchEvent(new Event(changeEvent))
}
