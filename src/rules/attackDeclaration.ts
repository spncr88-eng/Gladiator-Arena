import type { TeamId } from '../data'
import { perfectGuardUnavailable } from './perfectGuard'
import { weaponTargets } from './weaponTargeting'
import type { IntentResult } from './intents'
import type { GameState } from './types'

export type AttackDeclarationCommand =
  | { type: 'target'; attackerId: string; defenderId: string }
  | { type: 'pass-guard'; declarationId: number }
  | { type: 'cancel-target'; declarationId: number }

export function applyAttackDeclaration(state: GameState, command: AttackDeclarationCommand, actor: TeamId | null): IntentResult {
  const fail = (error: string): IntentResult => ({ ok: false, error })
  if (state.pendingAttack) return fail('Finish the current attack first.')
  const declaration = state.attackDeclaration
  if (command.type === 'target') {
    if (!weaponTargets(state, command.attackerId).some(g => g.id === command.defenderId)) return fail('Choose a legal enemy target.')
    const attacker = state.gladiators.find(g => g.id === command.attackerId)!
    if (actor && actor !== attacker.team) return fail('Only the attacker may choose a target.')
    if (declaration?.attackerId === command.attackerId && declaration.defenderId === command.defenderId) return { ok: true, state }
    const ready = perfectGuardUnavailable({ ...state, attackDeclaration: null }, command.defenderId) !== null
    return { ok: true, state: { ...state, nextDiceEventId: state.nextDiceEventId + 1,
      attackDeclaration: { id: state.nextDiceEventId, attackerId: command.attackerId, defenderId: command.defenderId, defenderReady: ready } } }
  }
  if (!declaration || declaration.id !== command.declarationId) return fail('This target selection has ended.')
  const owner = command.type === 'pass-guard' ? declaration.defenderId : declaration.attackerId
  if (actor && state.gladiators.find(g => g.id === owner)?.team !== actor) return fail('Wait for the other player’s choice.')
  if (command.type === 'cancel-target') return { ok: true, state: { ...state, attackDeclaration: null } }
  if (declaration.defenderReady) return fail('The defender has already responded.')
  return { ok: true, state: { ...state, attackDeclaration: { ...declaration, defenderReady: true } } }
}

export function attackResponseUnavailable(state: GameState, attackerId: string, defenderId: string): string | null {
  const declaration = state.attackDeclaration
  if (declaration) {
    if (declaration.attackerId !== attackerId || declaration.defenderId !== defenderId) return 'Choose this target before selecting an attack.'
    if (!declaration.defenderReady) return 'Wait for the defender to declare Perfect Guard or pass.'
  } else if (perfectGuardUnavailable(state, defenderId) === null) {
    return 'Choose a target and allow the defender to respond before selecting an attack.'
  }
  return null
}
