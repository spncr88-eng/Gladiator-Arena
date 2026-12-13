const STORAGE_KEY = 'arena-tray-join-timing-v1'
// Spencer's chosen game default.
export const DEFAULT_TRAY_JOIN_OFFSET = -0.6
export const TRAY_JOIN_OFFSET_MIN = -0.75
export const TRAY_JOIN_OFFSET_MAX = 0.75

function normalize(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.max(TRAY_JOIN_OFFSET_MIN, Math.min(TRAY_JOIN_OFFSET_MAX, value)) * 100) / 100
    : DEFAULT_TRAY_JOIN_OFFSET
}

/** Negative is before the lock; positive is after it. */
export function loadTrayJoinOffset(): number {
  try { return normalize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')) }
  catch { return DEFAULT_TRAY_JOIN_OFFSET }
}

let offset = loadTrayJoinOffset()
export const getTrayJoinOffset = () => offset

/** Preview immediately. Persistence is explicit through Save timing. */
export function setTrayJoinOffset(value: number): number {
  offset = normalize(value)
  return offset
}

export function saveTrayJoinOffset(): boolean {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(offset)); return true }
  catch { return false }
}
