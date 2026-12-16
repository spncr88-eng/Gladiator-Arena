import { expect, it } from 'vitest'
import { hexDistance, legalMoves } from '../../rules'
import { equippedAttackPool, weaponAttackUnavailable } from '../../rules/weaponAttacks'
import { tableSheets } from './tableCharacterSheets'
import { characterSheet } from './playerBoardLab/characterSheet'
import {
  combatAttackTargets,
  combatPracticeSheets,
  createCombatPracticeState,
  gladiatorsAreAdjacent,
  moveInCombat,
  selectCombatGladiator,
} from './combatPractice'

it('equips a two-handed hammer and sword with shield in player order without changing saved gear', () => {
  const state = createCombatPracticeState(undefined, 2, ['B', 'D'])
  const saved = tableSheets()
  const sheets = combatPracticeSheets(saved, state)
  const [one, two] = state.gladiators
  expect(one).toMatchObject({ weaponId: 'war-hammer', offhandWeaponId: null })
  expect(two).toMatchObject({ weaponId: 'gladius', offhandWeaponId: 'shield' })
  expect(equippedAttackPool(one)).toEqual([{ color: 'red', count: 3 }])
  expect(equippedAttackPool(two)).toEqual([{ color: 'black', count: 3 }])
  const cards = (team: string) => characterSheet(sheets[team as keyof typeof sheets]).equipment.map(c => c.id)
  expect(cards(one.team)).toEqual(['helmet', 'cuirass', 'greaves', 'war-hammer'])
  expect(cards(two.team)).toEqual(['helmet', 'cuirass', 'greaves', 'gladius', 'shield'])
  expect(saved).toEqual(tableSheets())
})

it('allows repeated practice moves but tracks movement for Staggering Blow until changing fighters', () => {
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
  expect(state.hasMoved).toBe(true)
  expect(weaponAttackUnavailable(selectCombatGladiator(state, first.id), first.id, second.id, 'staggering-blow', true)).toContain('moved')
  expect(state.hasAttacked).toBe(false)
  expect(legalMoves(state, first.id).length).toBeGreaterThan(0)

  const other = selectCombatGladiator(state, second.id)
  expect(weaponAttackUnavailable(other, second.id, first.id, 'staggering-blow', true)).toBeNull()
  expect(combatAttackTargets(other).map((g) => g.id)).toEqual([first.id])
  expect(moveInCombat(other, first.id, second.position)).toBe(other)
})
