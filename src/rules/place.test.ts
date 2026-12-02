import { describe, expect, it } from 'vitest'
import { applyIntent } from './intents'
import { createInitialState, createMatchRng } from './state'

describe('place intent (tabletop)', () => {
  it('places a gladiator on an empty arena hex', () => {
    const rng = createMatchRng(1)
    const state = createInitialState()
    const id = state.gladiators[0]!.id
    const result = applyIntent(
      state,
      { type: 'place', gladiatorId: id, to: { q: 0, r: 0 } },
      rng,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(
      result.state.gladiators.find((g) => g.id === id)?.position,
    ).toEqual({ q: 0, r: 0 })
    expect(result.state.selectedId).toBe(id)
  })

  it('rejects occupied hexes and out-of-arena hexes', () => {
    const rng = createMatchRng(1)
    const state = createInitialState()
    const a = state.gladiators[0]!
    const b = state.gladiators[1]!
    const ontoB = applyIntent(
      state,
      { type: 'place', gladiatorId: a.id, to: { ...b.position } },
      rng,
    )
    expect(ontoB.ok).toBe(false)
    const outside = applyIntent(
      state,
      { type: 'place', gladiatorId: a.id, to: { q: 9, r: 9 } },
      rng,
    )
    expect(outside.ok).toBe(false)
  })
})
