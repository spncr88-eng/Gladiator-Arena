import { useSyncExternalStore } from 'react'

const KEY = 'arena-table-lighting-v1'
export const LIGHTING_MIN = 25
export const LIGHTING_MAX = 250
function readBrightness() {
  try {
    const raw = localStorage.getItem(KEY)
    const value = raw === null ? 100 : Number(raw)
    return Number.isFinite(value) ? Math.max(LIGHTING_MIN, Math.min(LIGHTING_MAX, value)) : 100
  } catch { return 100 }
}
let brightness = readBrightness()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const snapshot = () => brightness
export function useLightingBrightness() { return useSyncExternalStore(subscribe, snapshot, () => 100) }
export function setLightingBrightness(value: number) {
  if (!Number.isFinite(value)) return
  brightness = Math.max(LIGHTING_MIN, Math.min(LIGHTING_MAX, value))
  try { localStorage.setItem(KEY, String(brightness)) } catch { /* Keep the session control usable. */ }
  listeners.forEach(listener => listener())
}
