import type { TeamId } from '../../data'
import { clearLinkedTrayPlaces } from './linkedTrayMemory'

const STORAGE_KEY = 'arena-attack-tray-place-v1'

export type AttackTrayPlace = {
  x: number
  z: number
  yaw: number
  /** Locked stop Q and E should continue from. */
  index: number
}

/**
 * First appearance in a match uses the spot beside the attacker and the
 * locked default facing. After the player moves or turns the tray, or after
 * that first appearance closes, later attacks return to the saved place.
 */
export function openingTrayPlace(
  saved: AttackTrayPlace | null,
  anchor: { x: number; z: number },
  defaultYaw: number,
): AttackTrayPlace {
  if (saved) return saved
  return { x: anchor.x, z: anchor.z, yaw: defaultYaw, index: 0 }
}

export function readAttackTrayPlace(): AttackTrayPlace | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '') as Partial<AttackTrayPlace>
    if (
      !raw ||
      typeof raw.x !== 'number' || !Number.isFinite(raw.x) ||
      typeof raw.z !== 'number' || !Number.isFinite(raw.z) ||
      typeof raw.yaw !== 'number' || !Number.isFinite(raw.yaw)
    ) return null
    const index = typeof raw.index === 'number' && Number.isInteger(raw.index) && raw.index >= 0 ? raw.index : 0
    return { x: raw.x, z: raw.z, yaw: raw.yaw, index }
  } catch {
    return null
  }
}

export function rememberAttackTrayPlace(place: AttackTrayPlace): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(place))
  } catch { /* The open tray still holds the spot. */ }
}

/** Turn a yaw around to the opposite facing, staying in (-π, π]. */
export function mirroredYaw(yaw: number): number {
  return Math.atan2(Math.sin(yaw + Math.PI), Math.cos(yaw + Math.PI))
}

/**
 * The same tray seen from the opposite seat: 180° around the table center.
 * Doing it twice returns the original spot.
 */
export function flipTrayPlace(place: AttackTrayPlace): AttackTrayPlace {
  return {
    x: -place.x,
    z: -place.z,
    yaw: mirroredYaw(place.yaw),
    index: place.index,
  }
}

/**
 * Saved places are stored from red's side of the board. Blue flies to that
 * spot turned around, so both players meet the tray from their own side.
 * With nothing saved yet, blue still parks beside its own gladiator, facing
 * the opposite way.
 */
export function trayPlaceForSeat(
  team: TeamId,
  saved: AttackTrayPlace | null,
  anchor: { x: number; z: number },
  defaultYaw: number,
): AttackTrayPlace {
  if (team === 'B' && saved) return flipTrayPlace(saved)
  if (team === 'B') {
    return { x: anchor.x, z: anchor.z, yaw: mirroredYaw(defaultYaw), index: 0 }
  }
  return openingTrayPlace(saved, anchor, defaultYaw)
}

/** Write the spot back in red's frame so the next flight can mirror it. */
export function trayPlaceToRemember(team: TeamId, shown: AttackTrayPlace): AttackTrayPlace {
  if (team === 'B') return flipTrayPlace(shown)
  return shown
}

/** A new match starts from the default floating spot again. */
export function clearAttackTrayPlace(): void {
  clearLinkedTrayPlaces()
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch { /* The next attack still starts from the default spot. */ }
}
