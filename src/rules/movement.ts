import { MOVE_ALLOWANCE, type HexCoord } from '../data'
import { hexKey, hexNeighbors, inArena } from './hex'
import { canMove } from './queries'
import type { GameState, GladiatorId } from './types'

/** Fixed move. Blue dice do not change this distance. */
export function movementAllowance(state: GameState, id: GladiatorId): number {
  const g = state.gladiators.find((x) => x.id === id)
  if (!g || g.defeated) return 0
  return MOVE_ALLOWANCE
}

/**
 * Reachable empty hexes within the fixed move allowance.
 * Occupied hexes are impassable (cannot enter or path through).
 * Empty when the gladiator is not allowed to move this activation.
 */
export function legalMoves(state: GameState, id: GladiatorId): HexCoord[] {
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator) return []
  if (!canMove(state, id)) return []

  const allowance = movementAllowance(state, id)
  if (allowance <= 0) return []

  const occupied = new Set(
    state.gladiators
      .filter((g) => g.id !== id)
      .map((g) => hexKey(g.position)),
  )

  const startKey = hexKey(gladiator.position)
  const best = new Map<string, number>()
  best.set(startKey, 0)

  const queue: { hex: HexCoord; cost: number }[] = [
    { hex: gladiator.position, cost: 0 },
  ]
  const reachable: HexCoord[] = []

  while (queue.length > 0) {
    const current = queue.shift()!
    if (current.cost >= allowance) continue

    for (const next of hexNeighbors(current.hex)) {
      if (!inArena(next)) continue
      const key = hexKey(next)
      if (occupied.has(key)) continue

      const nextCost = current.cost + 1
      const prev = best.get(key)
      if (prev !== undefined && prev <= nextCost) continue

      best.set(key, nextCost)
      if (key !== startKey && prev === undefined) {
        reachable.push(next)
      }
      if (nextCost < allowance) {
        queue.push({ hex: next, cost: nextCost })
      }
    }
  }

  return reachable
}

export function isLegalMove(
  state: GameState,
  id: GladiatorId,
  to: HexCoord,
): boolean {
  const key = hexKey(to)
  return legalMoves(state, id).some((h) => hexKey(h) === key)
}
