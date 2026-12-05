import { describe, expect, it } from 'vitest'
import { createInitialState, hexEquals } from '../../rules'
import { placeMiniature } from './freePlacement'

describe('free miniature placement', () => {
  it('preserves sub-hex drop coordinates and lets two pieces share a logical hex', () => {
    let state = createInitialState()
    const [a, b] = state.gladiators
    state = placeMiniature(state, a.id, { x: 0.27, z: 0.18 })
    state = placeMiniature(state, b.id, { x: -0.28, z: -0.2 })
    expect(state.gladiators[0].tabletopPosition).toEqual({ x: 0.27, z: 0.18 })
    expect(state.gladiators[1].tabletopPosition).toEqual({ x: -0.28, z: -0.2 })
    expect(hexEquals(state.gladiators[0].position, state.gladiators[1].position)).toBe(true)
    expect(state.round).toBe(1)
  })
  it('keeps the original position for invalid or outside-arena drops', () => {
    const state = createInitialState(), id = state.gladiators[0].id
    expect(placeMiniature(state, id, { x: Infinity, z: 0 })).toBe(state)
    expect(placeMiniature(state, id, { x: 999, z: 999 })).toBe(state)
  })
})

