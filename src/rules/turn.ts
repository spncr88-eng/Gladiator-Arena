import { STAMINA_CONFIG } from '../data'
import { teamsInOrder } from './initiative'
import { legalMoves } from './movement'
import { allActivated, checkWinner, eligibleActivators } from './queries'
import { weaponTargets as attackTargets } from './weaponTargeting'
import { availableWeaponAttacks, weaponAttackUnavailable } from './weaponAttacks'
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

/** True when the active fighter can still move to a hex or attack someone. */
function hasRemainingAction(state: GameState): boolean {
  const id = state.activeGladiatorId
  if (!id) return false
  if (legalMoves(state, id).length > 0) return true
  const active = state.gladiators.find(g => g.id === id)
  return !!active && attackTargets(state, id).some(target => availableWeaponAttacks(active)
    .some(attack => !weaponAttackUnavailable(state, id, target.id, attack.id, true)))
}

function finishActive(state: GameState): GameState {
  const id = state.activeGladiatorId
  if (!id) return state
  const name = state.gladiators.find((g) => g.id === id)?.name ?? id
  let next: GameState = {
    ...state,
    activatedIds: state.activatedIds.includes(id)
      ? state.activatedIds
      : [...state.activatedIds, id],
  }
  next = appendLog(next, `${name} ends activation.`)
  next = advanceAfterActivation(next)
  if (next.phase !== 'activation' || !next.actingTeam || next.activeGladiatorId) {
    return next
  }
  const upcoming = eligibleActivators(next, next.actingTeam)[0]
  if (!upcoming) return next
  next = {
    ...next,
    activeGladiatorId: upcoming.id,
    selectedId: upcoming.id,
    hasMoved: false,
    hasAttacked: false,
  }
  return appendLog(next, `${upcoming.name} activates.`)
}

/**
 * A turn is one move and one attack, in either order. It also ends as soon as
 * the active fighter cannot do either — for example after a move that leaves
 * nobody in reach. The next fighter who can still act starts immediately.
 */
export function concludeActivation(state: GameState): GameState {
  let current = state
  for (let step = 0; step <= current.gladiators.length; step++) {
    if (current.phase !== 'activation' || !current.activeGladiatorId) return current
    if (hasRemainingAction(current)) return current
    current = finishActive(current)
  }
  return current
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
          tacticId: null,
          tacticRevealed: false,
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
      phase: 'chooseTactic',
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
    `Round ${nextRound} — choose new initiation cards.`,
  )
}
