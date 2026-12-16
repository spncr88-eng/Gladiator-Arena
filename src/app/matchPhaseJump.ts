import type { TeamId } from '../data'
import { createChooseTacticState, type GameState } from '../rules'

/** Jump to a playable movement turn; legal attacks remain available after the move. */
export function createMovementPhaseState(playtest?: GameState['playtest'], playerCount?: number, teams?: readonly TeamId[]) {
  const base = createChooseTacticState(playtest, playerCount, teams)
  const first = base.gladiators[0]
  return { ...base, phase: 'activation' as const, activeGladiatorId: first.id, selectedId: first.id,
    actingTeam: first.team, actingFirst: first.team,
    playtest: { ...base.playtest, freeMovement: undefined, combatPractice: undefined },
    log: [{ id: 0, text: 'Movement — take a legal move, then attack if in range or end your turn.' }],
  }
}
