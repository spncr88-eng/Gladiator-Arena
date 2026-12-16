import { expect, it } from 'vitest'
import { applyCombatCommand, type CombatCommand } from './combatExchange'
import { createInitialState } from './state'
import { weaponTargets } from './weaponTargeting'
import { weaponAttackUnavailable } from './weaponAttacks'
import type { GameState } from './types'

function fight() {
  const state = createInitialState(2)
  const [attacker, defender] = state.gladiators
  state.phase = 'activation'
  state.activeGladiatorId = attacker.id
  Object.assign(attacker, { position: { q: 0, r: 0 }, weaponId: 'gladius', focus: 0, stamina: 2 })
  Object.assign(defender, { position: { q: 2, r: -2 }, focus: 0, health: 10 })
  state.gladiators = [attacker, defender]
  return state
}

const hit = { next: () => .8, int: () => 6 }
function run(state: GameState, action: CombatCommand, now = 0) {
  const outcome = applyCombatCommand(state, action, null, now, hit)
  if (!outcome.ok) throw Error(outcome.error)
  return outcome.state
}

it('targets in all six directions, including without a weapon, but never extends Slash', () => {
  const state = fight(), [attacker, enemy] = state.gladiators
  expect(weaponAttackUnavailable(state, attacker.id, enemy.id, 'sword-slash')).toBeTruthy()
  attacker.weaponId = ''
  for (const [q, r] of [[0, 3], [0, -3], [3, 0], [-3, 0], [3, -3], [-3, 3]]) {
    enemy.position = { q, r }
    expect(weaponTargets(state, attacker.id)).toEqual([enemy])
    expect(weaponAttackUnavailable(state, attacker.id, enemy.id, 'groundbreaker', true)).toBeNull()
  }
  for (const [q, r] of [[1, 1], [3, -1], [4, 0]]) {
    enemy.position = { q, r }
    expect(weaponTargets(state, attacker.id)).toEqual([])
    expect(weaponAttackUnavailable(state, attacker.id, enemy.id, 'groundbreaker', true)).toBeTruthy()
  }
  enemy.position = { q: 0, r: -3 }
  attacker.stamina = 1
  expect(weaponAttackUnavailable(state, attacker.id, enemy.id, 'groundbreaker', true)).toContain('2 Stamina')
})

it('shares two red dice along the chosen ray, applying guard and armor individually and paying only once', () => {
  let state = fight()
  const [attacker, target] = state.gladiators
  target.focus = 5
  state.gladiators.push({ ...target, id: 'near', focus: 0, position: { q: 1, r: -1 } },
    { ...target, id: 'far', focus: 0, position: { q: 3, r: -3 }, armorPool: [{ color: 'gold', count: 1 }] },
    { ...target, id: 'behind', position: { q: -1, r: 1 } }, { ...target, id: 'side', position: { q: 1, r: 0 } })
  state = run(state, { type: 'choose-attack', abilityId: 'groundbreaker', attackerId: attacker.id, defenderId: target.id })
  expect(state.pendingAttack).toBeFalsy()
  state = run(state, { type: 'perfect-guard', gladiatorId: target.id })
  const attackId = state.pendingAttack!.id
  expect(state.pendingAttack!.exchange!.attackDice.map(die => die.color)).toEqual(['red', 'red'])
  state = run(state, { type: 'advance', attackId }, 5000)
  state = run(state, { type: 'roll-attack', attackId }, 5000)
  expect(state.gladiators[0]).toMatchObject({ stamina: 2, focus: 0 })
  state = run(state, { type: 'finish-defense', attackId }, 8000)
  expect(state.gladiators.map(g => g.focus)).toEqual([1, 1, 1, 1, 5, 5])
  expect(state.gladiators[0].stamina).toBe(0)
  expect(state.gladiators.slice(1).map(g => g.health)).toEqual([10, 6, 6 + state.pendingAttack!.additionalResults![1].totalProtection!, 10, 10])
  expect(state.pendingAttack!.additionalResults![1].armorRolls).toHaveLength(1)
  expect(applyCombatCommand(state, { type: 'finish-defense', attackId }, null, 9000, hit).ok).toBe(false)
})
