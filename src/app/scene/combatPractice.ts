import type { TeamId } from '../../data'
import type { HexCoord } from '../../data'
import { attackTargets, hexDistance, hexEquals, isLegalMove, type GameState } from '../../rules'
import { appendLog } from '../../rules/turn'
import { createMovementSandboxState } from './movementSandbox'

export function isCombatPractice(state: GameState): boolean {
  return state.playtest.combatPractice === true
}

/**
 * Fighters on their gates. Anyone can walk, and an adjacent enemy can be
 * attacked. The attack does not spend a turn or resolve dice.
 */
export function createCombatPracticeState(
  playtest?: GameState['playtest'],
  playerCount?: number,
  teams?: readonly TeamId[],
): GameState {
  const sandbox = createMovementSandboxState(playtest, playerCount, teams)
  return {
    ...sandbox,
    hasAttacked: false,
    playtest: { ...sandbox.playtest, freeMovement: true, combatPractice: true },
    log: [
      {
        id: 0,
        text: 'Combat — move a gladiator, then left-click an enemy beside them to attack.',
      },
    ],
    nextLogId: 1,
  }
}

/** Choose who walks next. Attacks stay available. */
export function selectCombatGladiator(state: GameState, id: string): GameState {
  if (!isCombatPractice(state)) return state
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || gladiator.defeated) return state
  if (state.activeGladiatorId === id && state.selectedId === id && !state.hasMoved) return state
  return {
    ...state,
    phase: 'activation',
    activeGladiatorId: id,
    selectedId: id,
    hasMoved: false,
    hasAttacked: false,
  }
}

/** Step onto a lit hex and leave that gladiator free to move or attack. */
export function moveInCombat(state: GameState, id: string, to: HexCoord): GameState {
  if (!isCombatPractice(state) || state.activeGladiatorId !== id) return state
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
      hasAttacked: false,
    },
    `${gladiator.name} moves to (${to.q}, ${to.r}).`,
  )
}

/** Two living gladiators share a side, so combat stops offering walks. */
export function gladiatorsAreAdjacent(state: GameState): boolean {
  const living = state.gladiators.filter((g) => !g.defeated)
  for (let i = 0; i < living.length; i += 1) {
    for (let j = i + 1; j < living.length; j += 1) {
      if (hexDistance(living[i]!.position, living[j]!.position) === 1) return true
    }
  }
  return false
}

/** Enemies standing on a hex that touches the acting gladiator. */
export function combatAttackTargets(state: GameState) {
  if (!isCombatPractice(state) || !state.activeGladiatorId) return []
  return attackTargets(state, state.activeGladiatorId)
}
