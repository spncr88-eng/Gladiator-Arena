import { expect, it } from 'vitest'
import { createInitialState } from './state'
import type { GameState } from './types'
import { movePath } from './movement'
import { traceMovePreviewPath, validatedMoveTrail } from './tracedMovement'

const origin = { q: 0, r: 0 }, first = { q: 1, r: 0 }, second = { q: 0, r: 1 }, third = { q: -1, r: 1 }
function setup(): GameState {
  const base = createInitialState()
  const self = { ...base.gladiators[0], position: origin }
  return { ...base, phase: 'activation', activeGladiatorId: self.id,
    hasMoved: false, gladiators: [self] }
}

it('keeps a three-step detour to an adjacent hex instead of optimizing it', () => {
  const state = setup(), id = state.activeGladiatorId!
  const snapshot = JSON.stringify(state)
  let trail = traceMovePreviewPath(state, id, first)!
  trail = traceMovePreviewPath(state, id, second, trail)!
  trail = traceMovePreviewPath(state, id, third, trail)!
  expect(trail).toEqual([origin, first, second, third])
  expect(movePath(state, id, third)).toEqual([origin, third])
  expect(validatedMoveTrail(state, id, trail)).toEqual(trail)
  expect(JSON.stringify(state)).toBe(snapshot)
})

it('ignores a fourth step and gaps rather than finding a shortcut', () => {
  const state = setup(), id = state.activeGladiatorId!
  const trail = [origin, first, second, third]
  expect(traceMovePreviewPath(state, id, { q: -2, r: 1 }, trail)).toEqual(trail)
  expect(traceMovePreviewPath(state, id, { q: 3, r: 0 }, [origin])).toEqual([origin])
  expect(validatedMoveTrail(state, id, [...trail, { q: -2, r: 1 }])).toBeNull()
})

it('erases back to a visited hex without mutating the previous trace', () => {
  const state = setup(), id = state.activeGladiatorId!
  const trail = [origin, first, second, third]
  expect(traceMovePreviewPath(state, id, first, trail)).toEqual([origin, first])
  expect(traceMovePreviewPath(state, id, origin, trail)).toEqual([origin])
  expect(trail).toEqual([origin, first, second, third])
})

it('rejects occupied hexes, invalid chains, and moves outside the activation window', () => {
  const state = setup(), id = state.activeGladiatorId!
  state.gladiators.push({ ...state.gladiators[0], id: 'blocker', position: first })
  expect(traceMovePreviewPath(state, id, first)).toEqual([origin])
  expect(validatedMoveTrail(state, id, [origin, first, second])).toBeNull()
  expect(validatedMoveTrail(state, id, [origin, second, origin])).toBeNull()
  expect(validatedMoveTrail(state, id, [origin, { q: 20, r: 0 }])).toBeNull()
  expect(traceMovePreviewPath({ ...state, hasMoved: true }, id, second)).toBeNull()
  expect(traceMovePreviewPath({ ...state, phase: 'deployment' }, id, second)).toBeNull()
})
