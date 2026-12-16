import type { HexCoord } from '../data'
import { hexDistance, hexEquals, hexKey, inArena } from './hex'
import { movementAllowance } from './movement'
import { canMove } from './queries'
import type { GameState, GladiatorId } from './types'

/** Validate the supplied chain as-is. A legal detour is never replaced with a shorter walk. */
export function validatedMoveTrail(state: GameState, id: GladiatorId,
  path: readonly HexCoord[] | null | undefined): HexCoord[] | null {
  const gladiator = state.gladiators.find(g => g.id === id)
  if (!gladiator || gladiator.defeated || !canMove(state, id) || !path?.length
    || !hexEquals(path[0]!, gladiator.position)
    || path.length - 1 > movementAllowance(state, id)) return null
  const occupied = new Set(state.gladiators.filter(g => g.id !== id).map(g => hexKey(g.position)))
  const visited = new Set([hexKey(path[0]!)])
  for (let index = 1; index < path.length; index++) {
    const hex = path[index]!, key = hexKey(hex)
    if (!inArena(hex) || occupied.has(key) || visited.has(key)
      || hexDistance(path[index - 1]!, hex) !== 1) return null
    visited.add(key)
  }
  return path.map(hex => ({ ...hex }))
}

/** Append only the hovered neighbor. Backtracking erases; gaps and extra steps do nothing. */
export function traceMovePreviewPath(state: GameState, id: GladiatorId, to: HexCoord,
  previous?: readonly HexCoord[]): HexCoord[] | null {
  const gladiator = state.gladiators.find(g => g.id === id)
  if (!gladiator || gladiator.defeated || !canMove(state, id)) return null
  const trail = validatedMoveTrail(state, id, previous) ?? [{ ...gladiator.position }]
  const existing = trail.findIndex(hex => hexEquals(hex, to))
  if (existing >= 0) return trail.slice(0, existing + 1)
  if (trail.length - 1 >= movementAllowance(state, id)
    || hexDistance(trail[trail.length - 1]!, to) !== 1) return trail
  return validatedMoveTrail(state, id, [...trail, to]) ?? trail
}
