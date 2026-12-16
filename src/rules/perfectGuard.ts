import { PERFECT_GUARD } from '../data/perfectGuard'
import type { TeamId } from '../data'
import type { IntentResult } from './intents'
import { appendLog } from './turn'
import type { GameState } from './types'

export function perfectGuardUnavailable(state: GameState, gladiatorId: string): string | null {
  const fighter = state.gladiators.find(g => g.id === gladiatorId)
  if (!fighter || fighter.defeated) return 'Choose a living gladiator.'
  if (state.phase !== 'activation') return 'Available during combat.'
  if (state.pendingAttack) return 'Declare before the incoming attack is revealed.'
  if (fighter.perfectGuard) return 'Perfect Guard is ready for the next enemy attack.'
  if (state.attackDeclaration?.defenderId === gladiatorId && state.attackDeclaration.defenderReady) return 'The response window has closed for this attack.'
  if ((fighter.focus ?? 0) < PERFECT_GUARD.focusCost) return `Requires ${PERFECT_GUARD.focusCost} Focus; ${fighter.focus ?? 0} available.`
  return null
}

/** Test grant for every current fighter; no weapon restriction or turn expenditure. */
export function declarePerfectGuard(state: GameState, gladiatorId: string, actor: TeamId | null = null): IntentResult {
  const fighter = state.gladiators.find(g => g.id === gladiatorId)
  if (actor && fighter?.team !== actor) return { ok: false, error: 'Only this gladiator’s owner may declare Perfect Guard.' }
  const error = perfectGuardUnavailable(state, gladiatorId)
  if (error) return { ok: false, error }
  return { ok: true, state: appendLog({ ...state,
    attackDeclaration: state.attackDeclaration?.defenderId === gladiatorId
      ? { ...state.attackDeclaration, defenderReady: true } : state.attackDeclaration,
    gladiators: state.gladiators.map(g => g.id === gladiatorId
      ? { ...g, perfectGuard: true } : g),
  }, state.attackDeclaration?.defenderId === gladiatorId ? `${fighter!.name} finishes their defensive response.` : `${fighter!.name} readies a defensive ability.`) }
}
