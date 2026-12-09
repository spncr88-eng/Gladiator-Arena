import { STAMINA_CONFIG } from '../data'
import { teamsInOrder } from './initiative'
import { allActivated, checkWinner, eligibleActivators } from './queries'
import type { GameState, LogEntry } from './types'

export function appendLog(state: GameState, text: string): GameState {
  const entry: LogEntry = { id: state.nextLogId, text }
  return {
    ...state,
    log: [...state.log, entry],
    nextLogId: state.nextLogId + 1,
  }
}

export function applyWinnerIfAny(state: GameState): GameState {
  const winner = checkWinner(state)
  if (!winner) return state
  return appendLog(
    {
      ...state,
      phase: 'matchOver',
      winner,
      activeGladiatorId: null,
      actingTeam: null,
    },
    `Team ${winner} wins!`,
  )
}

export function advanceAfterActivation(state: GameState): GameState {
  const cleared: GameState = {
    ...state,
    activeGladiatorId: null,
    hasMoved: false,
    hasAttacked: false,
  }

  const withWinner = applyWinnerIfAny(cleared)
  if (withWinner.phase === 'matchOver') return withWinner

  if (allActivated(cleared)) {
    return appendLog(
      { ...cleared, phase: 'betweenRound', actingTeam: null },
      `Round ${cleared.round} complete.`,
    )
  }

  const current = cleared.actingTeam
  if (!current) {
    return cleared
  }

  const later = teamsInOrder(current).slice(1)
  const next = later.find((team) => eligibleActivators(cleared, team).length > 0)
  if (next) return { ...cleared, actingTeam: next }
  if (eligibleActivators(cleared, current).length > 0) {
    return appendLog(
      { ...cleared, actingTeam: current },
      `The other sides have no activations left — Team ${current} continues.`,
    )
  }

  return appendLog(
    { ...cleared, phase: 'betweenRound', actingTeam: null },
    `Round ${cleared.round} complete.`,
  )
}

export function beginNextRound(state: GameState): GameState {
  const gladiators = state.gladiators.map((g) =>
    g.defeated
      ? g
      : {
          ...g,
          stamina: Math.min(
            g.staminaMax,
            g.stamina + STAMINA_CONFIG.regenPerRound,
          ), // Cap is this fighter's maximum, which can be above the starting 4.
        },
  )
  const nextRound = state.round + 1
  return appendLog(
    {
      ...state,
      gladiators,
      phase: 'table',
      round: nextRound,
      initiativeRolls: null,
      initiativeWinner: null,
      actingFirst: null,
      actingTeam: null,
      activatedIds: [],
      activeGladiatorId: null,
      hasMoved: false,
      hasAttacked: false,
      lastCombat: null,
      diceEvent: null,
      selectedId: null,
    },
    `Round ${nextRound} — free tabletop placement.`,
  )
}
