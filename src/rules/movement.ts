import { MOVE_ALLOWANCE, type HexCoord } from '../data'
import { hexDistance, hexEquals, hexKey, hexNeighbors, inArena } from './hex'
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

/**
 * Shortest walk from the gladiator to `to`, including both ends.
 * Null when that hex is outside the move allowance or blocked.
 * The gladiator's own hex is a one-step path so hovering home clears a preview.
 */
export function movePath(
  state: GameState,
  id: GladiatorId,
  to: HexCoord,
): HexCoord[] | null {
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || !canMove(state, id)) return null

  const startKey = hexKey(gladiator.position)
  if (hexKey(to) === startKey) return [{ ...gladiator.position }]

  const allowance = movementAllowance(state, id)
  if (allowance <= 0 || !inArena(to)) return null

  const occupied = new Set(
    state.gladiators
      .filter((g) => g.id !== id)
      .map((g) => hexKey(g.position)),
  )
  if (occupied.has(hexKey(to))) return null

  const parent = new Map<string, string | null>()
  const byKey = new Map<string, HexCoord>()
  parent.set(startKey, null)
  byKey.set(startKey, gladiator.position)

  const queue: { hex: HexCoord; cost: number }[] = [
    { hex: gladiator.position, cost: 0 },
  ]
  const goal = hexKey(to)

  while (queue.length > 0) {
    const current = queue.shift()!
    if (current.cost >= allowance) continue
    for (const next of hexNeighbors(current.hex)) {
      if (!inArena(next)) continue
      const key = hexKey(next)
      if (occupied.has(key) || parent.has(key)) continue
      const nextCost = current.cost + 1
      if (nextCost > allowance) continue
      parent.set(key, hexKey(current.hex))
      byKey.set(key, next)
      if (key === goal) {
        const path: HexCoord[] = []
        let cursor: string | null = goal
        while (cursor) {
          path.push(byKey.get(cursor)!)
          cursor = parent.get(cursor) ?? null
        }
        path.reverse()
        return path
      }
      queue.push({ hex: next, cost: nextCost })
    }
  }

  return null
}

/**
 * Path to draw under the pointer.
 * A reachable empty hex uses the exact walk. A hex past movement range uses the
 * reachable hex closest to the pointer. A hex with a gladiator on it does not
 * retarget the preview — the last path stays until the pointer is over open ground.
 * Null only when there is nothing to aim at, which keeps the last preview.
 */
export function movePreviewPath(
  state: GameState,
  id: GladiatorId,
  to: HexCoord,
): HexCoord[] | null {
  const exact = movePath(state, id, to)
  if (exact) return exact

  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || !canMove(state, id) || !inArena(to)) return null
  const occupied = state.gladiators.some(
    (g) => g.id !== id && !g.defeated && hexEquals(g.position, to),
  )
  if (occupied) return null

  const reachable = legalMoves(state, id)
  let best: HexCoord | null = null
  let bestGap = Infinity
  let bestSteps = -1
  for (const hex of reachable) {
    const gap = hexDistance(hex, to)
    const steps = hexDistance(gladiator.position, hex)
    if (gap < bestGap || (gap === bestGap && steps > bestSteps)) {
      best = hex
      bestGap = gap
      bestSteps = steps
    }
  }
  if (!best) return null
  return movePath(state, id, best)
}

export function isLegalMove(
  state: GameState,
  id: GladiatorId,
  to: HexCoord,
): boolean {
  const key = hexKey(to)
  return legalMoves(state, id).some((h) => hexKey(h) === key)
}
