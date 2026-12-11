import { ARENA_CONFIG, type HexCoord } from '../../data'
import { GLADIATOR_MODELS, type MiniatureId } from './gladiatorModels'

export type FrontLineSlot = {
  id: MiniatureId
  /** Hex the sculpt stands on. */
  hex: HexCoord
  /** The next hex along world +Z, which is forward at yaw 0. */
  forward: HexCoord
}

/**
 * One sculpt per hex, west to east, with the forward hex one step south.
 * That south step is world +Z, the direction a yaw of 0 already faces.
 */
export function frontLineSlots(): FrontLineSlot[] {
  const ids = Object.keys(GLADIATOR_MODELS) as MiniatureId[]
  return ids.map((id, index) => {
    const hex = { q: -3 + index, r: -1 }
    return { id, hex, forward: { q: hex.q, r: hex.r + 1 } }
  })
}

export function hexInsideArena(hex: HexCoord): boolean {
  const s = -hex.q - hex.r
  const distance = Math.max(Math.abs(hex.q), Math.abs(hex.r), Math.abs(s))
  return distance <= ARENA_CONFIG.radius
}
