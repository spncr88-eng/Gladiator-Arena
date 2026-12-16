import type { TeamId } from '../data'
import { applyAttackDeclaration } from './attackDeclaration'
import type { LinkedTrayPlace } from './combatTrayGlide'
import type { IntentResult } from './intents'
import type { GameState } from './types'
import { weaponAttackUnavailable } from './weaponAttacks'

/** Lock an attack choice without revealing it, spending resources, or opening trays. */
export function chooseAttack(state: GameState, attackerId: string, defenderId: string, abilityId: string, trayPose: LinkedTrayPlace | undefined, actor: TeamId | null): IntentResult {
  if (actor && state.gladiators.find(g => g.id === attackerId)?.team !== actor) return { ok: false, error: 'Only the attacker may choose an attack.' }
  if (trayPose && ![trayPose.x, trayPose.z, trayPose.yaw].every(Number.isFinite)) return { ok: false, error: 'Invalid tray position.' }
  const error = weaponAttackUnavailable(state, attackerId, defenderId, abilityId, true)
  if (error) return { ok: false, error }
  const targeted = applyAttackDeclaration(state, { type: 'target', attackerId, defenderId }, actor)
  if (!targeted.ok) return targeted
  return { ok: true, state: { ...targeted.state, attackDeclaration: {
    ...targeted.state.attackDeclaration!, attackChoice: { abilityId, trayPose },
  } } }
}
