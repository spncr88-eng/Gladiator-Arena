import { useLayoutEffect, useRef } from 'react'
import type { HexCoord, TeamId } from '../../data'
import {
  deploymentSide,
  hexDistance,
  hexEquals,
  hexKey,
  hexNeighbors,
  inArena,
  isDeploymentHex,
  seatedTeams,
  type GameState,
  type Phase,
} from '../../rules'
import { hexToWorld } from './hexMath'

/**
 * Yaw so model +Z aims at (targetX, targetZ) from (fromX, fromZ).
 * Three.js Y-up: after rotY(θ), local +Z → (sin θ, 0, cos θ).
 */
export function yawToward(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
): number {
  const dx = targetX - fromX
  const dz = targetZ - fromZ
  if (dx * dx + dz * dz < 1e-8) return 0
  return Math.atan2(dx, dz)
}

/** World yaw for a step from one hex to another. */
export function stepFacingYaw(from: HexCoord, to: HexCoord): number {
  const [x0, , z0] = hexToWorld(from, 1)
  const [x1, , z1] = hexToWorld(to, 1)
  return yawToward(x0, z0, x1, z1)
}

/**
 * The adjacent hex the walk entered `to` from.
 * A one-hex step is `from` itself. A longer move uses the last step of the
 * shortest walk, not the straight line from the start. Two shortest walks
 * can enter through different neighbors; the path the player followed is
 * passed in separately and wins over this tie.
 */
export function previousAdjacentHex(
  from: HexCoord,
  to: HexCoord,
  occupied: readonly HexCoord[] = [],
): HexCoord {
  if (hexDistance(from, to) <= 1) return from
  const blocked = new Set(occupied.map(hexKey))
  blocked.delete(hexKey(from))
  blocked.delete(hexKey(to))
  const parent = new Map<string, string | null>()
  parent.set(hexKey(from), null)
  const queue = [from]
  const goal = hexKey(to)
  while (queue.length > 0) {
    const current = queue.shift()!
    for (const next of hexNeighbors(current)) {
      if (!inArena(next)) continue
      const key = hexKey(next)
      if (blocked.has(key) || parent.has(key)) continue
      parent.set(key, hexKey(current))
      if (key === goal) {
        const behindKey = parent.get(goal)
        if (!behindKey) return from
        return hexFromKey(behindKey)
      }
      queue.push(next)
    }
  }
  return from
}

/** Face forward: away from the adjacent hex just left, toward the hex landed on. */
export function forwardFromPreviousHex(
  from: HexCoord,
  to: HexCoord,
  occupied: readonly HexCoord[] = [],
): number {
  return stepFacingYaw(previousAdjacentHex(from, to, occupied), to)
}

function angleDelta(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
}

/**
 * Yaw toward an enemy on a neighboring hex.
 * Several neighbors: face the one closest to the direction of the step.
 * Null when the landing hex is not beside an enemy.
 */
export function adjacentEnemyYaw(
  to: HexCoord,
  from: HexCoord,
  enemyHexes: readonly HexCoord[],
): number | null {
  const adjacent = enemyHexes.filter((hex) => hexDistance(to, hex) === 1)
  if (adjacent.length === 0) return null
  const step = stepFacingYaw(from, to)
  let best = adjacent[0]!
  let bestDelta = Infinity
  for (const hex of adjacent) {
    const yaw = stepFacingYaw(to, hex)
    const delta = angleDelta(yaw, step)
    if (delta < bestDelta) {
      bestDelta = delta
      best = hex
    }
  }
  return stepFacingYaw(to, best)
}

/** West looks along +q into the arena. East looks back along -q. */
export function deploymentFacingYaw(side: 'west' | 'east'): number {
  return side === 'west'
    ? stepFacingYaw({ q: 0, r: 0 }, { q: 1, r: 0 })
    : stepFacingYaw({ q: 0, r: 0 }, { q: -1, r: 0 })
}

function hexFromKey(key: string): HexCoord {
  const [q, r] = key.split(',')
  return { q: Number(q), r: Number(r) }
}

/**
 * Settled yaw when a fighter's hex changes.
 * Deployment onto a gate looks across the arena. A later step looks along
 * the move, looking forward off the adjacent hex just left. Standing beside
 * an enemy does not turn anyone; that happens when an attack is committed.
 * Null leaves the current facing alone.
 */
export function facingForHexChange(args: {
  phase: Phase
  previousPhase: Phase | null
  team: TeamId
  seated: readonly TeamId[]
  from: HexCoord | null
  to: HexCoord
  /** Other pieces. A longer walk steps around them, so the last hex can bend. */
  occupied?: readonly HexCoord[]
  /**
   * The hex the shown path stepped in from. Facing uses this neighbor so a
   * tie between shortest walks does not turn him toward the other route.
   */
  enteredFrom?: HexCoord | null
}): number | null {
  const { phase, previousPhase, team, seated, from, to } = args
  if (from && hexEquals(from, to)) return null
  const side = deploymentSide(team, seated)
  if (!side) return null
  const onGate = isDeploymentHex(team, to, undefined, seated)
  const wasOnGate = from != null && isDeploymentHex(team, from, undefined, seated)
  const deployingOnGate =
    onGate &&
    (phase === 'deployment' ||
      ((from == null || previousPhase === 'table' || previousPhase === 'deployment') &&
        phase !== 'table' &&
        !wasOnGate))
  if (deployingOnGate) return deploymentFacingYaw(side)
  if (!from || phase === 'deployment') return null
  const entered = args.enteredFrom
  if (entered && hexDistance(entered, to) === 1 && !hexEquals(entered, to)) {
    return stepFacingYaw(entered, to)
  }
  return forwardFromPreviousHex(from, to, args.occupied)
}

/** The step a path click committed, consumed once the miniature lands. */
export type EnteredFromStep = {
  id: string
  to: HexCoord
  from: HexCoord
}

/** Both fighters look at each other. Neither yaw moves the other piece. */
export function attackFacingYaws(
  attacker: HexCoord,
  defender: HexCoord,
): { attacker: number; defender: number } {
  return {
    attacker: stepFacingYaw(attacker, defender),
    defender: stepFacingYaw(defender, attacker),
  }
}

export function attackFaceUpdate(
  gladiators: readonly { id: string; position: HexCoord }[],
  attackerId: string,
  defenderId: string,
  token: number,
): { yaws: Record<string, number>; arrivals: Record<string, YawArrival> } | null {
  const attacker = gladiators.find((g) => g.id === attackerId)
  const defender = gladiators.find((g) => g.id === defenderId)
  if (!attacker || !defender || attackerId === defenderId) return null
  const yaws = attackFacingYaws(attacker.position, defender.position)
  return {
    yaws: { [attackerId]: yaws.attacker, [defenderId]: yaws.defender },
    arrivals: {
      [attackerId]: { land: yaws.attacker, settle: yaws.attacker, token },
      [defenderId]: { land: yaws.defender, settle: yaws.defender, token },
    },
  }
}

export type YawArrival = {
  /** Present so the turn can start. The spin begins from the angle already shown. */
  land: number
  /** Facing the miniature turns onto. */
  settle: number
  token: number
}

/** Board miniatures face their gate when deployed, and the step when they move. */
export function useBoardGladiatorFacing(
  state: GameState,
  enabled: boolean,
  yawOffsets: Record<string, number>,
  setYawOffsets: (update: (current: Record<string, number>) => Record<string, number>) => void,
  enteredFromRef?: { current: EnteredFromStep | null },
): void {
  const seen = useRef<{ phase: Phase; positions: Record<string, string> } | null>(null)
  const yawRef = useRef(yawOffsets)
  yawRef.current = yawOffsets
  const setRef = useRef(setYawOffsets)
  setRef.current = setYawOffsets

  // Before paint, so the piece does not flash the old facing on the new hex.
  useLayoutEffect(() => {
    const seated = seatedTeams(state.gladiators)
    const previous = seen.current
    const positions: Record<string, string> = {}
    const applied: Record<string, number> = {}
    const pending = enteredFromRef?.current ?? null
    if (
      pending &&
      enteredFromRef &&
      previous?.positions[pending.id] === hexKey(pending.to)
    ) {
      enteredFromRef.current = null
    }
    for (const g of state.gladiators) {
      const key = hexKey(g.position)
      positions[g.id] = key
      if (!enabled || g.defeated) continue
      const oldKey = previous?.positions[g.id]
      if (previous && oldKey === key) continue
      const enteredFrom =
        pending && pending.id === g.id && hexEquals(pending.to, g.position)
          ? pending.from
          : null
      const yaw = facingForHexChange({
        phase: state.phase,
        previousPhase: previous?.phase ?? null,
        team: g.team,
        seated,
        from: oldKey ? hexFromKey(oldKey) : null,
        to: g.position,
        occupied: state.gladiators.filter((other) => other.id !== g.id).map((other) => other.position),
        enteredFrom,
      })
      if (yaw == null) continue
      if (!previous && yawRef.current[g.id] != null) continue
      applied[g.id] = yaw
    }
    seen.current = { phase: state.phase, positions }
    if (!enabled || Object.keys(applied).length === 0) return
    setRef.current((current) => {
      let changed = false
      const next = { ...current }
      for (const [id, yaw] of Object.entries(applied)) {
        if (next[id] === yaw) continue
        next[id] = yaw
        changed = true
      }
      return changed ? next : current
    })
  }, [enabled, state.gladiators, state.phase])
}
