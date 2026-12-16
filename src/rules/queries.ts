import type { TeamId } from '../data'
import type { HexCoord } from '../data'
import { hexDistance } from './hex'
import type { GameState, GladiatorId, GladiatorState } from './types'

export function survivingGladiators(state: GameState): GladiatorState[] {
  return state.gladiators.filter((g) => !g.defeated)
}

export function isActivated(state: GameState, id: GladiatorId): boolean {
  return state.activatedIds.includes(id)
}

export function eligibleActivators(
  state: GameState,
  team: TeamId,
): GladiatorState[] {
  return survivingGladiators(state).filter(
    (g) => g.team === team && !isActivated(state, g.id),
  )
}

export function canActivate(state: GameState, id: GladiatorId): boolean {
  if (state.phase !== 'activation') return false
  if (state.activeGladiatorId !== null) return false
  if (state.actingTeam === null) return false
  const g = state.gladiators.find((x) => x.id === id)
  if (!g || g.defeated) return false
  if (g.team !== state.actingTeam) return false
  return !isActivated(state, id)
}

export function canMove(state: GameState, id: GladiatorId): boolean {
  if (state.pendingAttack || state.attackDeclaration) return false
  if (state.phase !== 'activation') return false
  if (state.activeGladiatorId !== id) return false
  if (state.hasMoved && !state.playtest.combatPractice) return false
  return true
}

export function canAttack(state: GameState, id: GladiatorId): boolean {
  if (state.pendingAttack) return false
  if (state.phase !== 'activation') return false
  if (state.activeGladiatorId !== id) return false
  if (state.hasAttacked) return false
  return true
}

export function attackTargets(
  state: GameState,
  attackerId: GladiatorId,
): GladiatorState[] {
  if (!canAttack(state, attackerId)) return []
  const attacker = state.gladiators.find((g) => g.id === attackerId)
  if (!attacker) return []
  return attackTargetsAt(state, attackerId, attacker.position)
}

/** Living enemies standing on a hex that touches `from`, wherever the attacker is now. */
export function attackTargetsAt(
  state: GameState,
  attackerId: GladiatorId,
  from: HexCoord,
): GladiatorState[] {
  const attacker = state.gladiators.find((g) => g.id === attackerId)
  if (!attacker || attacker.defeated) return []
  return survivingGladiators(state).filter(
    (g) =>
      g.id !== attackerId &&
      g.team !== attacker.team &&
      hexDistance(from, g.position) === 1,
  )
}

export function isAttackTarget(
  state: GameState,
  attackerId: GladiatorId,
  defenderId: GladiatorId,
): boolean {
  return attackTargets(state, attackerId).some((g) => g.id === defenderId)
}

export function allActivated(state: GameState): boolean {
  return survivingGladiators(state).every((g) => isActivated(state, g.id))
}

/** Winning team if the other side has no survivors. */
export function checkWinner(state: GameState): TeamId | null {
  const teams = [
    ...new Set(survivingGladiators(state).map((g) => g.team)),
  ]
  if (teams.length === 1) return teams[0]!
  if (teams.length === 0) return 'A'
  return null
}
