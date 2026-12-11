import type { TeamId } from '../../data'
import type { HexCoord } from '../../data'
import { createChooseTacticState, hexEquals, isLegalMove, type GameState } from '../../rules'
import { appendLog } from '../../rules/turn'

export function isMovementSandbox(state: GameState): boolean {
  return state.playtest.freeMovement === true
}

/**
 * Fighters already standing on their gate hexes, ready to be walked
 * by hand. Turn order, attacks, and the one-move limit stay off.
 */
export function createMovementSandboxState(
  playtest?: GameState['playtest'],
  playerCount?: number,
  teams?: readonly TeamId[],
): GameState {
  const placed = createChooseTacticState(playtest, playerCount, teams)
  return {
    ...placed,
    phase: 'activation',
    selectedId: null,
    deploymentConfirmed: placed.deploymentConfirmed,
    activeGladiatorId: null,
    actingTeam: null,
    actingFirst: null,
    initiativeRolls: null,
    initiativeWinner: null,
    activatedIds: [],
    hasMoved: false,
    hasAttacked: true,
    playtest: { ...placed.playtest, freeMovement: true },
    log: [
      {
        id: 0,
        text: 'Movement practice — left-click a gladiator, then left-click a lit hex. You can move the same one again.',
      },
    ],
    nextLogId: 1,
  }
}

/** Choose who walks next. Any living fighter, including the one who just moved. */
export function selectMovementGladiator(state: GameState, id: string): GameState {
  if (!isMovementSandbox(state)) return state
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || gladiator.defeated) return state
  if (state.activeGladiatorId === id && state.selectedId === id && !state.hasMoved) return state
  return {
    ...state,
    phase: 'activation',
    activeGladiatorId: id,
    selectedId: id,
    hasMoved: false,
    hasAttacked: true,
  }
}

/** Step onto a lit hex and leave that gladiator free to move again. */
export function moveInSandbox(state: GameState, id: string, to: HexCoord): GameState {
  if (!isMovementSandbox(state) || state.activeGladiatorId !== id) return state
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || gladiator.defeated) return state
  if (hexEquals(gladiator.position, to) || !isLegalMove(state, id, to)) return state
  const gladiators = state.gladiators.map((g) =>
    g.id === id ? { ...g, position: { ...to }, tabletopPosition: undefined } : g,
  )
  return appendLog(
    {
      ...state,
      gladiators,
      selectedId: id,
      activeGladiatorId: id,
      hasMoved: false,
      hasAttacked: true,
    },
    `${gladiator.name} moves to (${to.q}, ${to.r}).`,
  )
}
