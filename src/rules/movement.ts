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

function occupiedHexes(state: GameState, id: GladiatorId): Set<string> {
  return new Set(
    state.gladiators
      .filter((g) => g.id !== id)
      .map((g) => hexKey(g.position)),
  )
}

function copyHexes(hexes: readonly HexCoord[], count: number): HexCoord[] {
  return hexes.slice(0, count).map((hex) => ({ q: hex.q, r: hex.r }))
}

/** The walk still on screen, or null when it is not a legal chain from the gladiator. */
function trailFromHere(
  previous: readonly HexCoord[] | null | undefined,
  start: HexCoord,
  allowance: number,
  occupied: Set<string>,
): readonly HexCoord[] | null {
  if (!previous || previous.length === 0) return null
  if (!hexEquals(previous[0]!, start)) return null
  if (previous.length - 1 > allowance) return null
  for (let i = 1; i < previous.length; i++) {
    const prev = previous[i - 1]!
    const cur = previous[i]!
    if (hexDistance(prev, cur) !== 1) return null
    if (!inArena(cur) || occupied.has(hexKey(cur))) return null
  }
  return previous
}

/**
 * Keep the lit walk when the pointer's hex still touches it.
 * Hovering a hex beside the destination replaces the end, so the hex before
 * it stays. Hovering past the destination extends the walk. Hovering a hex
 * already on it shortens the walk back to that hex.
 * The caller drops this walk when it is longer than the shortest one.
 */
function chainedMovePreview(
  previous: readonly HexCoord[],
  to: HexCoord,
  allowance: number,
  occupied: Set<string>,
): HexCoord[] | null {
  if (!inArena(to) || occupied.has(hexKey(to))) return null

  const already = previous.findIndex((hex) => hexEquals(hex, to))
  if (already >= 0) return copyHexes(previous, already + 1)

  const touches: number[] = []
  for (let i = 0; i < previous.length; i++) {
    if (hexDistance(previous[i]!, to) === 1 && i + 1 <= allowance) touches.push(i)
  }
  if (touches.length === 0) return null

  const beforeEnd = previous.length - 2
  const branchAt =
    beforeEnd >= 0 && touches.includes(beforeEnd)
      ? beforeEnd
      : touches[touches.length - 1]!
  return [...copyHexes(previous, branchAt + 1), { q: to.q, r: to.r }]
}

type TrailAffinity = {
  prefix: number
  overlap: number
  proximity: number
}

/** How closely a shortest walk follows the path already on the board. */
function trailAffinity(path: readonly HexCoord[], trail: readonly HexCoord[]): TrailAffinity {
  let prefix = 0
  const shared = Math.min(path.length, trail.length)
  for (let i = 1; i < shared; i++) {
    if (!hexEquals(path[i]!, trail[i]!)) break
    prefix += 1
  }
  let overlap = 0
  let proximity = 0
  for (let i = 1; i < path.length; i++) {
    let nearest = Infinity
    for (const step of trail) {
      const gap = hexDistance(path[i]!, step)
      if (gap < nearest) nearest = gap
    }
    if (nearest === 0) overlap += 1
    else proximity += nearest
  }
  return { prefix, overlap, proximity }
}

function prefersTrail(candidate: TrailAffinity, current: TrailAffinity): boolean {
  if (candidate.prefix !== current.prefix) return candidate.prefix > current.prefix
  if (candidate.overlap !== current.overlap) return candidate.overlap > current.overlap
  return candidate.proximity < current.proximity
}

/**
 * Shortest walk to `goal` that stays nearest the lit path.
 * Ties keep the plain shortest walk the caller already has.
 */
function shortestWalkBeside(
  start: HexCoord,
  goal: HexCoord,
  steps: number,
  occupied: Set<string>,
  trail: readonly HexCoord[],
): HexCoord[] | null {
  if (steps <= 0 || !inArena(goal) || occupied.has(hexKey(goal))) return null
  let best: HexCoord[] | null = null
  let bestScore: TrailAffinity | null = null
  const path: HexCoord[] = [{ ...start }]

  const walk = () => {
    const here = path[path.length - 1]!
    const used = path.length - 1
    if (used === steps) {
      if (!hexEquals(here, goal)) return
      const score = trailAffinity(path, trail)
      if (!bestScore || prefersTrail(score, bestScore)) {
        best = path.map((hex) => ({ q: hex.q, r: hex.r }))
        bestScore = score
      }
      return
    }
    for (const next of hexNeighbors(here)) {
      if (!inArena(next) || occupied.has(hexKey(next))) continue
      if (path.some((hex) => hexEquals(hex, next))) continue
      if (used + 1 + hexDistance(next, goal) > steps) continue
      path.push(next)
      walk()
      path.pop()
    }
  }
  walk()
  return best
}

/** The plain shortest walk, or the same-length walk that hugs the lit path. */
function preferNearbyTrail(
  exact: HexCoord[],
  trail: readonly HexCoord[],
  occupied: Set<string>,
): HexCoord[] {
  const goal = exact[exact.length - 1]!
  const near = shortestWalkBeside(exact[0]!, goal, exact.length - 1, occupied, trail)
  if (!near) return exact
  if (prefersTrail(trailAffinity(near, trail), trailAffinity(exact, trail))) return near
  return exact
}

/**
 * Path to draw under the pointer.
 * A reachable empty hex keeps the previous walk when the new hex still chains
 * from it and that chain is still a shortest walk. A curve that spends an
 * extra hex to reach somewhere one or two steps away is dropped for the
 * short walk. When the walk has to be redrawn, the new one stays on the
 * same side of the old path. A hex past movement range uses the reachable
 * hex closest to the pointer. A hex with a gladiator on it does not retarget
 * the preview — the last path stays until the pointer is over open ground.
 * Null only when there is nothing to aim at, which keeps the last preview.
 */
export function movePreviewPath(
  state: GameState,
  id: GladiatorId,
  to: HexCoord,
  previous?: readonly HexCoord[] | null,
): HexCoord[] | null {
  const gladiator = state.gladiators.find((g) => g.id === id)
  const exact = movePath(state, id, to)
  if (exact) {
    if (gladiator && canMove(state, id)) {
      const occupied = occupiedHexes(state, id)
      const trail = trailFromHere(
        previous,
        gladiator.position,
        movementAllowance(state, id),
        occupied,
      )
      if (trail) {
        const chained = chainedMovePreview(
          trail,
          to,
          movementAllowance(state, id),
          occupied,
        )
        if (chained && chained.length === exact.length) return chained
        return preferNearbyTrail(exact, trail, occupied)
      }
    }
    return exact
  }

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
  const aimed = movePath(state, id, best)
  if (!aimed) return null
  const blocked = occupiedHexes(state, id)
  const trail = trailFromHere(
    previous,
    gladiator.position,
    movementAllowance(state, id),
    blocked,
  )
  if (!trail) return aimed
  return preferNearbyTrail(aimed, trail, blocked)
}

export function isLegalMove(
  state: GameState,
  id: GladiatorId,
  to: HexCoord,
): boolean {
  const key = hexKey(to)
  return legalMoves(state, id).some((h) => hexKey(h) === key)
}
