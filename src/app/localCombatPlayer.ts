import type { GameState } from '../rules'
import { selectCombatGladiator } from './scene/combatPractice'

/** Hotseat selection changes ownership, never the identity of an ongoing attacker. */
export function selectLocalCombatPlayer(state: GameState, id: string): GameState {
  if (!state.playtest.combatPractice) return state
  const fighter = state.gladiators.slice(0, 2).find(g => g.id === id)
  if (!fighter || fighter.defeated) return state
  if (state.pendingAttack || state.attackDeclaration) {
    return state.selectedId === id ? state : { ...state, selectedId: id }
  }
  return selectCombatGladiator(state, id)
}
