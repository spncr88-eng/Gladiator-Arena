import { linkedTrayPlace, type LinkedTrayPlace } from '../../rules/combatTrayGlide'

const STORAGE_KEY = 'arena-linked-tray-places-v1'

export function validLinkedTrayPlace(value: unknown): value is LinkedTrayPlace {
  if (!value || typeof value !== 'object') return false
  const pose = value as LinkedTrayPlace
  return [pose.x, pose.z, pose.yaw].every(n => typeof n === 'number' && Number.isFinite(n))
}

export function readLinkedTrayPlace(key: string): LinkedTrayPlace | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}')?.[key]
    return validLinkedTrayPlace(value) ? linkedTrayPlace(value, value.lowered === true) : null
  } catch { return null }
}

export function rememberLinkedTrayPlace(key: string, pose: LinkedTrayPlace) {
  if (!validLinkedTrayPlace(pose)) return
  try {
    let places: Record<string, LinkedTrayPlace> = {}
    try { places = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') ?? {} } catch { /* Replace damaged storage. */ }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...places, [key]: linkedTrayPlace(pose, pose.lowered === true) }))
  } catch { /* Shared match state still remembers the position. */ }
}

export function clearLinkedTrayPlaces() {
  try { sessionStorage.removeItem(STORAGE_KEY) } catch { /* Storage is optional. */ }
}
