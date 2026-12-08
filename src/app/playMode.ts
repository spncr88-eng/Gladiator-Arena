import { applyIntent, checkWinner, type GameState, type Intent, type Rng } from '../rules'

export type PlayMode = 'board' | 'automated'

/** A manual interlude preserves the suspended turn and all physical positions. */
export function resumeAutomation(state: GameState): GameState {
  const winner = checkWinner(state)
  if (winner) return { ...state, winner, phase: 'matchOver' }
  if (state.phase === 'table' || state.phase === 'chooseTactic' || state.phase === 'matchOver') {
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
  const turnAction = ['revealInitiative', 'chooseInitiativeOrder', 'selectActivatingGladiator', 'move', 'attack', 'endActivation', 'beginNextRound'].includes(intent.type)
  if (mode === 'board' && turnAction) return { ok: false as const, error: 'Turn automation is paused in Board game mode.' }
  return applyIntent(state, intent, rng)
}

export function adjustManualResource(state: GameState, mode: PlayMode, id: string, resource: 'health' | 'stamina', value: number): GameState {
  if (mode !== 'board' || !Number.isFinite(value)) return state
  return { ...state, gladiators: state.gladiators.map(g => {
    if (g.id !== id) return g
    const amount = Math.max(0, Math.min(resource === 'health' ? g.healthMax : g.staminaMax, Math.trunc(value)))
    return { ...g, [resource]: amount, ...(resource === 'health' ? { defeated: amount === 0 } : {}) }
  }) }
}
