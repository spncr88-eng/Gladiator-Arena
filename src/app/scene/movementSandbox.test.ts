import { expect, it } from 'vitest'
import { legalMoves } from '../../rules'
import {
  createMovementSandboxState,
  moveInSandbox,
  selectMovementGladiator,
} from './movementSandbox'

it('lets any gladiator move again along the lit hexes', () => {
  const start = createMovementSandboxState(undefined, 2, ['A', 'B'])
  expect(start.playtest.freeMovement).toBe(true)
  expect(start.activeGladiatorId).toBeNull()
  expect(legalMoves(start, start.gladiators[0]!.id)).toEqual([])

  const first = start.gladiators[0]!
  const second = start.gladiators[1]!
  const chosen = selectMovementGladiator(start, first.id)
  const firstSteps = legalMoves(chosen, first.id)
  expect(firstSteps.length).toBeGreaterThan(0)
  expect(legalMoves(chosen, second.id)).toEqual([])

  const once = moveInSandbox(chosen, first.id, firstSteps[0]!)
  expect(once.gladiators.find((g) => g.id === first.id)?.position).toEqual(firstSteps[0])
  expect(once.activeGladiatorId).toBe(first.id)
  expect(once.hasMoved).toBe(false)
  expect(legalMoves(once, first.id).length).toBeGreaterThan(0)

  const again = legalMoves(once, first.id)[0]!
  const twice = moveInSandbox(once, first.id, again)
  expect(twice.gladiators.find((g) => g.id === first.id)?.position).toEqual(again)
  expect(twice.activeGladiatorId).toBe(first.id)

  const switched = selectMovementGladiator(twice, second.id)
  expect(switched.activeGladiatorId).toBe(second.id)
  expect(legalMoves(switched, second.id).length).toBeGreaterThan(0)
  expect(legalMoves(switched, first.id)).toEqual([])
  expect(moveInSandbox(switched, first.id, again)).toBe(switched)
})
