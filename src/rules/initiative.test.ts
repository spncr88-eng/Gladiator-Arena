import { describe, expect, it } from 'vitest'
import { applyIntent } from './intents'
import { compareTeamInitiative, tacticSelections } from './initiative'
import { createRng } from './rng'
import { createInitialState, createMatchRng } from './state'
import type { GameState, InitiativeRoll } from './types'

function bids(
  entries: { id: string; team: 'A' | 'B'; value: number }[],
): InitiativeRoll[] {
  return entries.map((e) => ({
    gladiatorId: e.id,
    team: e.team,
    tacticId: 'tactic-walk',
    value: e.value,
  }))
}

function lock(state: GameState, id: string, tacticId: string, rng = createMatchRng(1)) {
  const result = applyIntent(state, { type: 'lockTactic', gladiatorId: id, tacticId }, rng)
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('compareTeamInitiative', () => {
  it('awards the team with the higher tactic value', () => {
    const r = bids([
      { id: 'a1', team: 'A', value: 4 },
      { id: 'b1', team: 'B', value: 3 },
    ])
    expect(compareTeamInitiative(r)).toBeGreaterThan(0)
  })

  it('breaks a top-value tie using the next teammate', () => {
    const r = bids([
      { id: 'a1', team: 'A', value: 4 },
      { id: 'a2', team: 'A', value: 0 },
      { id: 'b1', team: 'B', value: 4 },
      { id: 'b2', team: 'B', value: 1 },
    ])
    expect(compareTeamInitiative(r)).toBeLessThan(0)
  })

  it('returns 0 on a full tie', () => {
    const r = bids([
      { id: 'a1', team: 'A', value: 0 },
      { id: 'b1', team: 'B', value: 0 },
    ])
    expect(compareTeamInitiative(r)).toBe(0)
  })
})

describe('tactic initiative', () => {
  it('uses the locked cards and does not roll dice', () => {
    const rng = createMatchRng(7)
    let state: GameState = { ...createInitialState(), phase: 'initiative' }
    const a = state.gladiators.find((g) => g.team === 'A')!
    const b = state.gladiators.find((g) => g.team === 'B')!
    state = lock(state, a.id, 'tactic-haste', rng)
    state = lock(state, b.id, 'tactic-sprint', rng)
    expect(tacticSelections(state)).toEqual({
      [a.id]: { tacticId: 'tactic-haste', revealed: false },
      [b.id]: { tacticId: 'tactic-sprint', revealed: false },
    })
    for (const g of state.gladiators) {
      if (!g.tacticId) state = lock(state, g.id, 'tactic-walk', rng)
    }

    const revealed = applyIntent(state, { type: 'revealInitiative' }, rng)
    expect(revealed.ok).toBe(true)
    if (!revealed.ok) return
    state = revealed.state
    expect(state.phase).toBe('chooseOrder')
    expect(state.diceEvent).toBeNull()
    expect(state.initiativeWinner).toBe('A')
    expect(state.initiativeRolls?.map((r) => r.value)).toEqual([4, 3, 0, 0, 0, 0, 0, 0, 0])
    expect(tacticSelections(state)[a.id]).toEqual({ tacticId: 'tactic-haste', revealed: true })
    expect(tacticSelections(state)[b.id]).toEqual({ tacticId: 'tactic-sprint', revealed: true })

    const order = applyIntent(
      state,
      { type: 'chooseInitiativeOrder', actFirst: true },
      rng,
    )
    expect(order.ok).toBe(true)
    if (!order.ok) return
    expect(order.state.actingTeam).toBe('A')
  })

  it('resolves an exact tie with a random winner', () => {
    const rng = createMatchRng(1)
    let state: GameState = { ...createInitialState(), phase: 'initiative' }
    for (const g of state.gladiators) {
      state = lock(state, g.id, 'tactic-walk', rng)
    }
    const revealed = applyIntent(state, { type: 'revealInitiative' }, rng)
    expect(revealed.ok).toBe(true)
    if (!revealed.ok) return
    expect(state.gladiators.map(g => g.team)).toContain(revealed.state.initiativeWinner)
  })
})

describe('activation flow', () => {
  it('chooses order and alternates activations', () => {
    const rng = createMatchRng(7)
    let state: GameState = { ...createInitialState(), phase: 'initiative' }
    const a = state.gladiators.find((g) => g.team === 'A')!
    const b = state.gladiators.find((g) => g.team === 'B')!
    state = lock(state, a.id, 'tactic-haste', rng)
    state = lock(state, b.id, 'tactic-footwork', rng)
    for (const g of state.gladiators) {
      if (!g.tacticId) state = lock(state, g.id, 'tactic-walk', rng)
    }
    const revealed = applyIntent(state, { type: 'revealInitiative' }, rng)
    expect(revealed.ok).toBe(true)
    if (!revealed.ok) return
    state = revealed.state

    const winner = state.initiativeWinner!
    const order = applyIntent(
      state,
      { type: 'chooseInitiativeOrder', actFirst: true },
      rng,
    )
    expect(order.ok).toBe(true)
    if (!order.ok) return
    state = order.state
    expect(state.phase).toBe('activation')
    expect(state.actingTeam).toBe(winner)

    const firstId = state.gladiators.find((g) => g.team === winner)!.id
    const act = applyIntent(
      state,
      { type: 'selectActivatingGladiator', gladiatorId: firstId },
      rng,
    )
    expect(act.ok).toBe(true)
    if (!act.ok) return
    state = act.state
    expect(state.activeGladiatorId).toBe(firstId)

    const end = applyIntent(state, { type: 'endActivation' }, rng)
    expect(end.ok).toBe(true)
    if (!end.ok) return
    state = end.state
    expect(state.activatedIds).toContain(firstId)
    expect(state.activeGladiatorId).toBeNull()
    const other = winner === 'A' ? 'B' : 'A'
    expect(state.actingTeam).toBe(other)
  })

  it('rejects activating the wrong team and moving out of turn', () => {
    const rng = createRng(1)
    let state = createInitialState()
    state = {
      ...state,
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: null,
      activatedIds: [],
    }
    const enemy = state.gladiators.find((g) => g.team === 'B')!.id
    const bad = applyIntent(
      state,
      { type: 'selectActivatingGladiator', gladiatorId: enemy },
      rng,
    )
    expect(bad.ok).toBe(false)

    const ally = state.gladiators.find((g) => g.team === 'A')!.id
    const activated = applyIntent(
      state,
      { type: 'selectActivatingGladiator', gladiatorId: ally },
      rng,
    )
    expect(activated.ok).toBe(true)
    if (!activated.ok) return

    const sneak = applyIntent(
      activated.state,
      {
        type: 'move',
        gladiatorId: enemy,
        to: { q: 0, r: 0 },
      },
      rng,
    )
    expect(sneak.ok).toBe(false)
  })

  it('regenerates stamina up to each fighter\'s own maximum', () => {
    const rng = createMatchRng(3)
    let state = createInitialState()
    state = {
      ...state,
      gladiators: state.gladiators.map((g, i) => ({
        ...g,
        stamina: i === 0 ? 5 : 2,
        staminaMax: i === 0 ? 6 : 4,
      })),
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activatedIds: [],
      activeGladiatorId: null,
      hasMoved: false,
    }

    for (const team of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] as const) {
      state = { ...state, actingTeam: team }
      const id = state.gladiators.find(
        (g) => g.team === team && !state.activatedIds.includes(g.id),
      )!.id
      const act = applyIntent(
        state,
        { type: 'selectActivatingGladiator', gladiatorId: id },
        rng,
      )
      expect(act.ok).toBe(true)
      if (!act.ok) return
      const end = applyIntent(act.state, { type: 'endActivation' }, rng)
      expect(end.ok).toBe(true)
      if (!end.ok) return
      state = end.state
    }

    expect(state.phase).toBe('betweenRound')
    const next = applyIntent(state, { type: 'beginNextRound' }, rng)
    expect(next.ok).toBe(true)
    if (!next.ok) return
    const raised = next.state.gladiators[0]!
    const base = next.state.gladiators[1]!
    expect(raised.stamina).toBe(6)
    expect(raised.staminaMax).toBe(6)
    expect(base.stamina).toBe(3)
    expect(base.staminaMax).toBe(4)
  })

  it('ends the turn after a move and an attack, in either order', () => {
    const rng = createMatchRng(4)
    const quiet = {
      ...createInitialState(2, ['A', 'B']).playtest,
      redDiceCount: 0,
      blueDiceCount: 0,
      blackDiceCount: 0,
    }
    const facing = (): GameState => ({
      ...createInitialState(2, ['A', 'B']),
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: 'gla-a1',
      hasMoved: false,
      hasAttacked: false,
      playtest: quiet,
      gladiators: createInitialState(2, ['A', 'B']).gladiators.map((g) =>
        g.id === 'gla-a1'
          ? { ...g, position: { q: 0, r: 0 } }
          : { ...g, position: { q: 1, r: 0 } },
      ),
    })

    const attackedFirst = applyIntent(
      facing(),
      { type: 'attack', attackerId: 'gla-a1', defenderId: 'gla-b1' },
      rng,
    )
    expect(attackedFirst.ok).toBe(true)
    if (!attackedFirst.ok) return
    expect(attackedFirst.state.activeGladiatorId).toBe('gla-a1')
    expect(attackedFirst.state.hasAttacked).toBe(true)
    const thenMoved = applyIntent(
      attackedFirst.state,
      { type: 'move', gladiatorId: 'gla-a1', to: { q: 0, r: -1 } },
      rng,
    )
    expect(thenMoved.ok).toBe(true)
    if (!thenMoved.ok) return
    expect(thenMoved.state.activatedIds).toContain('gla-a1')
    expect(thenMoved.state.actingTeam).toBe('B')
    expect(thenMoved.state.activeGladiatorId).toBe('gla-b1')

    const movedFirst = applyIntent(
      facing(),
      { type: 'move', gladiatorId: 'gla-a1', to: { q: 1, r: -1 } },
      rng,
    )
    expect(movedFirst.ok).toBe(true)
    if (!movedFirst.ok) return
    expect(movedFirst.state.activeGladiatorId).toBe('gla-a1')
    expect(movedFirst.state.hasMoved).toBe(true)
    const thenAttacked = applyIntent(
      movedFirst.state,
      { type: 'attack', attackerId: 'gla-a1', defenderId: 'gla-b1' },
      rng,
    )
    expect(thenAttacked.ok).toBe(true)
    if (!thenAttacked.ok) return
    expect(thenAttacked.state.activatedIds).toContain('gla-a1')
    expect(thenAttacked.state.actingTeam).toBe('B')
    expect(thenAttacked.state.activeGladiatorId).toBe('gla-b1')
  })

  it('ends the turn after a move that leaves nobody to attack', () => {
    const rng = createMatchRng(4)
    const quiet = {
      ...createInitialState(2, ['A', 'B']).playtest,
      redDiceCount: 0,
      blueDiceCount: 0,
      blackDiceCount: 0,
    }
    const facing: GameState = {
      ...createInitialState(2, ['A', 'B']),
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: 'gla-a1',
      hasMoved: false,
      hasAttacked: false,
      playtest: quiet,
      gladiators: createInitialState(2, ['A', 'B']).gladiators.map((g) =>
        g.id === 'gla-a1'
          ? { ...g, position: { q: 0, r: 0 } }
          : { ...g, position: { q: 1, r: 0 } },
      ),
    }
    const movedAway = applyIntent(
      facing,
      { type: 'move', gladiatorId: 'gla-a1', to: { q: -3, r: 0 } },
      rng,
    )
    expect(movedAway.ok).toBe(true)
    if (!movedAway.ok) return
    expect(movedAway.state.gladiators.find((g) => g.id === 'gla-a1')!.position).toEqual({ q: -3, r: 0 })
    expect(movedAway.state.activatedIds).toContain('gla-a1')
    expect(movedAway.state.actingTeam).toBe('B')
    expect(movedAway.state.activeGladiatorId).toBe('gla-b1')
    expect(movedAway.state.hasMoved).toBe(false)
  })
})
