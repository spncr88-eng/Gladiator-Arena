import { describe, expect, it } from 'vitest'
import { ARENA_CONFIG } from '../../data'
import { createChooseTacticState, createDeploymentState, createInitialState, type GameState } from '../../rules'
import { hexToWorld } from './hexMath'
import { canLiftGladiator, placeMiniature } from './freePlacement'

describe('free miniature placement', () => {
  it('locks a confirmed team while the other team can still deploy', () => {
    const state = createDeploymentState(undefined, 2, ['A', 'B'])
    const [locked, waiting] = state.gladiators
    state.deploymentConfirmed = [locked.team]
    expect(canLiftGladiator(state, locked.id)).toBe(false)
    expect(canLiftGladiator(state, waiting.id)).toBe(true)
    expect(placeMiniature(state, locked.id, { x: 0, z: 0 })).toBe(state)
    const next = placeMiniature(state, waiting.id, { x: 2, z: 0 }, {
      [locked.id]: { x: 1, z: 1 },
      [waiting.id]: { x: 2, z: 0 },
    })
    expect(next.gladiators[0]).toBe(locked)
    expect(next.gladiators[1].tabletopPosition).toEqual({ x: 2, z: 0 })
  })

  it.each<GameState['phase']>(['chooseTactic', 'initiative', 'chooseOrder', 'activation', 'betweenRound', 'matchOver'])(
    'keeps lifting disabled during %s after deployment', (phase) => {
      const state = { ...createChooseTacticState(undefined, 2), phase }
      for (const gladiator of state.gladiators) {
        expect(canLiftGladiator(state, gladiator.id)).toBe(false)
        expect(placeMiniature(state, gladiator.id, { x: 0, z: 0 })).toBe(state)
      }
    },
  )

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

  it('centers a miniature dropped on a deployment hex', () => {
    const state = createDeploymentState(undefined, 2, ['A', 'B'])
    const id = state.gladiators.find((g) => g.team === 'A')!.id
    const hex = { q: -4, r: 0 }
    const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize)
    const next = placeMiniature(state, id, { x: x + 0.31, z: z - 0.22 })
    const placed = next.gladiators.find((g) => g.id === id)
    expect(placed?.position).toEqual(hex)
    expect(placed?.tabletopPosition).toEqual({ x, z })
  })

  it('keeps an off-zone deployment drop where it landed', () => {
    const state = createDeploymentState(undefined, 2, ['A', 'B'])
    const id = state.gladiators.find((g) => g.team === 'A')!.id
    const next = placeMiniature(state, id, { x: 0.27, z: 0.18 })
    expect(next.gladiators.find((g) => g.id === id)?.tabletopPosition).toEqual({
      x: 0.27,
      z: 0.18,
    })
  })

  it('keeps the original position for invalid drops', () => {
    const state = createInitialState(), id = state.gladiators[0]!.id
    expect(placeMiniature(state, id, { x: Infinity, z: 0 })).toBe(state)
    expect(placeMiniature(state, id, { x: 999, z: 999 })).toBe(state)
  })
})
