import { describe, expect, it } from 'vitest'
import { createInitialState } from '../../rules'
import { placeMiniature } from './freePlacement'

describe('free miniature placement', () => {
  it('preserves sub-hex drop coordinates when bases have room', () => {
    let state = createInitialState()
    const [a, b] = state.gladiators
    state = placeMiniature(state, a.id, { x: 0.27, z: 0.18 })
    state = placeMiniature(state, b.id, { x: 1.75, z: 0.65 })
    expect(state.gladiators[0].tabletopPosition).toEqual({ x: 0.27, z: 0.18 })
    expect(state.gladiators[1].tabletopPosition).toEqual({ x: 1.75, z: 0.65 })
    expect(state.round).toBe(1)
  })

  it('allows drops off the arena onto the table', () => {
    const state = createInitialState()
    const id = state.gladiators[0]!.id
    const next = placeMiniature(state, id, { x: 9.5, z: 0 })
    expect(next.gladiators.find((g) => g.id === id)?.tabletopPosition).toEqual({
      x: 9.5,
      z: 0,
    })
    // Off-board staging hex — not a gate deployment cell.
    expect(next.gladiators.find((g) => g.id === id)?.position).toEqual({
      q: 0,
      r: 0,
    })
  })

  it('keeps the original position for invalid drops', () => {
    const state = createInitialState(), id = state.gladiators[0]!.id
    expect(placeMiniature(state, id, { x: Infinity, z: 0 })).toBe(state)
    expect(placeMiniature(state, id, { x: 999, z: 999 })).toBe(state)
  })
})
