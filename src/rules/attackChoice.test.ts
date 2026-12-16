import { expect, it } from 'vitest'
import { applyCombatCommand, type CombatCommand } from './combatExchange'
import { createInitialState } from './state'
import { createRng } from './rng'
import type { GameState } from './types'
import type { TeamId } from '../data'

function fight() {
  const state = createInitialState(2), [a, b] = state.gladiators
  state.phase = 'activation'; state.activeGladiatorId = a.id; state.playtest.combatPractice = true
  a.weaponId = 'gladius'; a.position = { q: 0, r: 0 }; b.position = { q: 1, r: 0 }
  a.focus = b.focus = 6
  return state
}
function command(state: GameState, action: CombatCommand, actor: TeamId) {
  const result = applyCombatCommand(state, action, actor, 100, createRng(1))
  if (!result.ok) throw Error(result.error)
  return result.state
}

it('owner-validates choices, locks the chosen attack, and cancels without revealing or spending', () => {
  let state = fight()
  const [a, b] = state.gladiators
  const choose = { type: 'choose-attack' as const, attackerId: a.id, defenderId: b.id, abilityId: 'sword-slash' }
  expect(applyCombatCommand(state, choose, b.team, 0, createRng()).ok).toBe(false)
  state = command(state, choose, a.team)
  const declarationId = state.attackDeclaration!.id
  const locked = structuredClone(state)
  expect(applyCombatCommand(state, { ...choose, abilityId: 'sword-calculated-strike' }, a.team, 0, createRng()).ok).toBe(false)
  expect(state).toEqual(locked)
  state = command(state, { type: 'cancel-target', declarationId }, a.team)
  expect(state.attackDeclaration).toBeNull()
  expect(state.pendingAttack).toBeFalsy()
  expect(state.gladiators.map(g => g.focus)).toEqual([6, 6])
  expect(applyCombatCommand(state, { type: 'pass-guard', declarationId }, b.team, 0, createRng()).ok).toBe(false)
})

it.each(['guard', 'pass'] as const)('also allows the defender to %s first, revealing only after attack choice', response => {
  let state = fight()
  const [a, b] = state.gladiators
  state = command(state, { type: 'target', attackerId: a.id, defenderId: b.id }, a.team)
  state = command(state, response === 'guard' ? { type: 'perfect-guard', gladiatorId: b.id }
    : { type: 'pass-guard', declarationId: state.attackDeclaration!.id }, b.team)
  expect(state.pendingAttack).toBeFalsy()
  expect(state.gladiators[1].focus).toBe(6)
  state = command(state, { type: 'choose-attack', attackerId: a.id, defenderId: b.id, abilityId: 'sword-slash' }, a.team)
  expect(state.pendingAttack).toMatchObject({ abilityId: 'sword-slash', exchange: { stage: 'preparing' } })
  expect(state.gladiators[1].focus).toBe(response === 'guard' ? 1 : 6)
})
