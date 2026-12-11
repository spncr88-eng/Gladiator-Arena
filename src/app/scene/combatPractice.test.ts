import { expect, it } from 'vitest'
import { hexDistance, legalMoves } from '../../rules'
import {
  combatAttackTargets,
  createCombatPracticeState,
  gladiatorsAreAdjacent,
  moveInCombat,
  selectCombatGladiator,
} from './combatPractice'

it('lets a gladiator move and attack only an enemy beside them', () => {
  const start = createCombatPracticeState(undefined, 2, ['A', 'B'])
  expect(start.playtest.combatPractice).toBe(true)
  expect(combatAttackTargets(start)).toEqual([])
  expect(gladiatorsAreAdjacent(start)).toBe(false)

  const first = start.gladiators[0]!
  const second = start.gladiators[1]!
  let state = selectCombatGladiator(start, first.id)
  expect(legalMoves(state, first.id).length).toBeGreaterThan(0)
  expect(combatAttackTargets(state)).toEqual([])

  for (let step = 0; step < 12 && hexDistance(
    state.gladiators.find((g) => g.id === first.id)!.position,
    second.position,
  ) > 1; step += 1) {
    const steps = legalMoves(state, first.id)
    const closer = [...steps].sort((a, b) => hexDistance(a, second.position) - hexDistance(b, second.position))[0]
    expect(closer).toBeDefined()
    state = moveInCombat(state, first.id, closer!)
  }

  expect(hexDistance(
    state.gladiators.find((g) => g.id === first.id)!.position,
    second.position,
  )).toBe(1)
  expect(gladiatorsAreAdjacent(state)).toBe(true)
  expect(combatAttackTargets(state).map((g) => g.id)).toEqual([second.id])
  expect(state.hasMoved).toBe(false)
  expect(state.hasAttacked).toBe(false)
  expect(legalMoves(state, first.id).length).toBeGreaterThan(0)

  const other = selectCombatGladiator(state, second.id)
  expect(combatAttackTargets(other).map((g) => g.id)).toEqual([first.id])
  expect(moveInCombat(other, first.id, second.position)).toBe(other)
})
