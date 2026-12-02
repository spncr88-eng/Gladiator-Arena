import { describe, expect, it } from 'vitest'
import { applyIntent } from './intents'
import {
  compareTeamInitiative,
  resolveInitiative,
} from './initiative'
import { createRng } from './rng'
import { createInitialState, createMatchRng } from './state'
import type { GameState, InitiativeRoll } from './types'

function rolls(
  entries: { id: string; team: 'A' | 'B'; sum: number }[],
): InitiativeRoll[] {
  return entries.map((e) => ({
    gladiatorId: e.id,
    team: e.team,
    dice: [e.sum],
    sum: e.sum,
  }))
}

describe('compareTeamInitiative', () => {
  it('awards the team with the higher top sum', () => {
    const r = rolls([
      { id: 'a1', team: 'A', sum: 10 },
      { id: 'b1', team: 'B', sum: 9 },
    ])
    expect(compareTeamInitiative(r)).toBeGreaterThan(0)
  })

  it('breaks a top-sum tie using teammate sums', () => {
    const r = rolls([
      { id: 'a1', team: 'A', sum: 10 },
      { id: 'a2', team: 'A', sum: 4 },
      { id: 'b1', team: 'B', sum: 10 },
      { id: 'b2', team: 'B', sum: 7 },
    ])
    expect(compareTeamInitiative(r)).toBeLessThan(0)
  })

  it('returns 0 on a full tie', () => {
    const r = rolls([
      { id: 'a1', team: 'A', sum: 8 },
      { id: 'b1', team: 'B', sum: 8 },
    ])
    expect(compareTeamInitiative(r)).toBe(0)
  })
})

describe('resolveInitiative', () => {
  it('rerolls until decisive with a scripted rng', () => {
    const state = createInitialState()
    const even: GameState = {
      ...state,
      gladiators: state.gladiators.map((g) => ({ ...g, blue: 1 })),
    }

    // 1v1 with blue:1 — first pass [3,3] tie; second [6,1] A wins.
    const seq = [3, 3, 6, 1]
    let i = 0
    const rng = {
      next: () => 0,
      int: () => {
        const v = seq[i] ?? 1
        i++
        return v
      },
    }
    const result = resolveInitiative(even, rng)
    expect(result.rerolls).toBe(1)
    expect(result.winner).toBe('A')
    expect(result.rolls.map((r) => r.sum)).toEqual([6, 1])
  })
})

describe('activation flow', () => {
  it('rolls initiative, chooses order, alternates activations', () => {
    const rng = createMatchRng(7)
    let state: GameState = { ...createInitialState(), phase: 'initiative' }

    const rolled = applyIntent(state, { type: 'rollInitiative' }, rng)
    expect(rolled.ok).toBe(true)
    if (!rolled.ok) return
    state = rolled.state
    expect(state.phase).toBe('chooseOrder')
    expect(state.diceEvent?.kind).toBe('initiative')
    expect(state.initiativeWinner).toBeTruthy()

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

  it('completes a 1v1 round and begins the next with stamina regen', () => {
    const rng = createMatchRng(3)
    let state = createInitialState()
    state = {
      ...state,
      gladiators: state.gladiators.map((g) => ({ ...g, stamina: 2 })),
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activatedIds: [],
      activeGladiatorId: null,
      hasMoved: false,
    }

    for (const team of ['A', 'B'] as const) {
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
    expect(next.state.phase).toBe('table')
    expect(next.state.round).toBe(2)
    expect(next.state.activatedIds).toEqual([])
    expect(next.state.gladiators.every((g) => g.stamina === 3)).toBe(true)
  })
})
