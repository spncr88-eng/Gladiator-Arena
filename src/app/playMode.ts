import type { HexCoord } from '../data'
import { placeMiniature } from './scene/freePlacement'
import type { TablePositions } from './scene/tabletopMotion'
import { appendLog, concludeActivation } from '../rules/turn'
import { applyIntent, checkWinner, eligibleActivators, hexEquals, type GameState, type Intent, type Rng } from '../rules'

export type PlayMode = 'board' | 'automated' | 'combat'

/** A manual interlude preserves the suspended turn and all physical positions. */
export function resumeAutomation(state: GameState): GameState {
  const winner = checkWinner(state)
  if (winner) return { ...state, winner, phase: 'matchOver' }
  // Leave deployment and tactic choice alone. Those screens are how a match starts.
  if (state.phase === 'table' || state.phase === 'matchOver') {
    return { ...state, phase: 'initiative', winner: null, activeGladiatorId: null,
      activatedIds: [], actingTeam: null, actingFirst: null, initiativeRolls: null,
      initiativeWinner: null, hasMoved: false, hasAttacked: false }
  }
  return state
}

export function applyPlayIntent(state: GameState, mode: PlayMode, intent: Intent, rng: Rng) {
  if (intent.type === 'confirmDeployment') {
    return applyIntent(state, intent, rng)
  }
  if (intent.type === 'place') {
    if (state.phase === 'deployment') {
      return applyIntent(state, intent, rng)
    }
    if (mode !== 'board') return { ok: false as const, error: 'Switch to Board game mode for free placement.' }
    const result = applyIntent({ ...state, phase: 'table' }, intent, rng)
    return result.ok ? { ...result, state: { ...result.state, phase: state.phase } } : result
  }
  const turnAction = ['selectActivatingGladiator', 'move', 'attack', 'endActivation', 'beginNextRound'].includes(intent.type)
  if (mode === 'board' && turnAction) return { ok: false as const, error: 'Turn automation is paused in Board game mode.' }
  return applyIntent(state, intent, rng)
}

/** Start the next living fighter on the team whose turn it is. */
function beginTeamActivation(state: GameState, rng: Rng) {
  if (state.phase !== 'activation' || state.activeGladiatorId || !state.actingTeam) {
    return { ok: true as const, state }
  }
  const next = eligibleActivators(state, state.actingTeam)[0]
  if (!next) return { ok: true as const, state }
  return applyIntent(state, { type: 'selectActivatingGladiator', gladiatorId: next.id }, rng)
}

/**
 * Lock one side's initiation tactic. The phase stays open until every living
 * gladiator has one. The last lock reveals both cards and leaves the higher
 * initiative to choose whether that side acts first or second.
 */
export function lockInitiationTactic(
  state: GameState,
  gladiatorId: string,
  tacticId: string,
  rng: Rng,
) {
  if (state.phase !== 'chooseTactic') {
    return { ok: false as const, error: 'Not choosing a tactic' }
  }
  const locked = applyIntent(state, { type: 'lockTactic', gladiatorId, tacticId }, rng)
  if (!locked.ok) return locked
  const waiting = locked.state.gladiators.filter((g) => !g.defeated && !g.tacticId)
  if (waiting.length > 0) {
    const names = waiting.map((g) => g.name).join(' and ')
    return {
      ok: true as const,
      state: appendLog(
        locked.state,
        `${names} still needs a tactic. Switch Your color and choose for that side.`,
      ),
    }
  }
  return applyIntent(
    { ...locked.state, phase: 'initiative' },
    { type: 'revealInitiative' },
    rng,
  )
}

/** The initiative winner picks first or second. That side's turn starts, then the sides alternate. */
export function chooseActivationOrder(state: GameState, actFirst: boolean, rng: Rng) {
  const ordered = applyIntent(state, { type: 'chooseInitiativeOrder', actFirst }, rng)
  if (!ordered.ok) return ordered
  return beginTeamActivation(ordered.state, rng)
}

/**
 * Board drag. A hex change by the fighter who is acting spends their move,
 * then the turn passes when they cannot attack either.
 */
export function commitFreePlacement(
  state: GameState,
  id: string,
  position: { x: number; z: number },
  resolved?: TablePositions,
): GameState {
  const placed = placeMiniature(state, id, position, resolved)
  if (placed === state) return placed
  if (state.phase !== 'activation' || state.activeGladiatorId !== id || state.hasMoved) {
    return placed
  }
  const before = state.gladiators.find((g) => g.id === id)
  const after = placed.gladiators.find((g) => g.id === id)
  if (!before || !after || hexEquals(before.position, after.position)) return placed
  return concludeActivation({ ...placed, hasMoved: true })
}

/** Roll the acting fighter's attack against a chosen defender. Works in either play mode. */
export function attackAimedGladiator(state: GameState, defenderId: string, rng: Rng) {
  if (state.phase !== 'activation' || !state.activeGladiatorId) {
    return { ok: false as const, error: 'No gladiator is acting' }
  }
  return applyIntent(
    state,
    { type: 'attack', attackerId: state.activeGladiatorId, defenderId },
    rng,
  )
}

/** Step the acting gladiator onto a legal path hex. Works in either play mode. */
export function moveActiveGladiator(state: GameState, to: HexCoord, rng: Rng) {
  if (!state.activeGladiatorId) return { ok: false as const, error: 'No gladiator is acting' }
  const moved = applyIntent(
    state,
    { type: 'move', gladiatorId: state.activeGladiatorId, to },
    rng,
  )
  if (!moved.ok) return moved
  const id = state.activeGladiatorId
  return {
    ok: true as const,
    state: {
      ...moved.state,
      gladiators: moved.state.gladiators.map((g) =>
        g.id === id ? { ...g, tabletopPosition: undefined } : g,
      ),
    },
  }
}

/** Finish the current fighter. The other side activates next, until everyone has gone. */
export function passActivation(state: GameState, rng: Rng) {
  let current = state
  if (!current.activeGladiatorId) {
    const started = beginTeamActivation(current, rng)
    if (!started.ok) return started
    current = started.state
  }
  const ended = applyIntent(current, { type: 'endActivation' }, rng)
  if (!ended.ok) return ended
  return beginTeamActivation(ended.state, rng)
}

export function adjustManualResource(state: GameState, mode: PlayMode, id: string, resource: 'health' | 'stamina', value: number): GameState {
  if (mode !== 'board' || !Number.isFinite(value)) return state
  return { ...state, gladiators: state.gladiators.map(g => {
    if (g.id !== id) return g
    const amount = Math.max(0, Math.min(resource === 'health' ? g.healthMax : g.staminaMax, Math.trunc(value)))
    return { ...g, [resource]: amount, ...(resource === 'health' ? { defeated: amount === 0 } : {}) }
  }) }
}
