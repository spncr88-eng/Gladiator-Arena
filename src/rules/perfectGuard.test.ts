import { expect, it } from 'vitest'
import { applyCombatCommand, type CombatCommand } from './combatExchange'
import { declarePerfectGuard } from './perfectGuard'
import { resolveAttackRolls } from './combat'
import { applyIntent } from './intents'
import { createInitialState } from './state'
import type { GameState } from './types'
import type { IntentResult } from './intents'

const hits = { next: () => .8, int: () => 6 }
function fight() {
  const state = createInitialState(2)
  state.phase = 'activation'; state.playtest.combatPractice = true
  state.activeGladiatorId = state.gladiators[0].id
  state.gladiators = state.gladiators.map((g, i) => ({ ...g, focus: 10, health: 30, healthMax: 30,
    weaponId: 'gladius', offhandWeaponId: null, armorPool: [], position: { q: i, r: 0 } }))
  return state
}
function accepted(result: IntentResult) { if (!result.ok) throw Error(result.error); return result.state }
function command(state: GameState, action: CombatCommand, now = 0) {
  return accepted(applyCombatCommand(state, action, null, now, hits))
}
function attack(state: GameState, abilityId = 'sword-slash') {
  state = command(state, { type: 'target', attackerId: state.gladiators[0].id, defenderId: state.gladiators[1].id })
  if (!state.attackDeclaration!.defenderReady) state = command(state, { type: 'pass-guard', declarationId: state.attackDeclaration!.id })
  return command(state, { type: 'commit', attackerId: state.gladiators[0].id, defenderId: state.gladiators[1].id, abilityId })
}
function finish(state: GameState) {
  const attackId = state.pendingAttack!.id
  state = command(state, { type: 'advance', attackId }, 10000)
  state = command(state, { type: 'roll-attack', attackId }, 10000)
  return command(state, { type: 'finish-defense', attackId }, 14000)
}

it('reserves 5 Focus without spending it or an activation and rejects stacking or another owner', () => {
  const start = fight(), [a, b] = start.gladiators
  const action = { type: 'perfect-guard' as const, gladiatorId: b.id }
  expect(applyCombatCommand(start, action, a.team, 0, hits).ok).toBe(false)
  const next = accepted(applyCombatCommand(start, action, b.team, 0, hits))
  expect(next.gladiators[1]).toMatchObject({ focus: 10, perfectGuard: true })
  expect(next.activeGladiatorId).toBe(start.activeGladiatorId)
  expect(next.hasAttacked).toBe(start.hasAttacked)
  expect(next.pendingAttack).toBeFalsy()
  expect(declarePerfectGuard(next, b.id).ok).toBe(false)
  expect(start.gladiators[1].focus).toBe(10)
})

it.each(['low-focus', 'dead', 'unknown', 'setup', 'committed'] as const)('rejects %s declarations without changing state', reason => {
  let state = fight()
  const id = state.gladiators[1].id
  if (reason === 'low-focus') state.gladiators[1].focus = 4
  if (reason === 'dead') state.gladiators[1].defeated = true
  if (reason === 'setup') state.phase = 'deployment'
  if (reason === 'committed') state = attack(state)
  const before = structuredClone(state)
  expect(declarePerfectGuard(state, reason === 'unknown' ? 'missing' : id).ok).toBe(false)
  expect(state).toEqual(before)
})

it('blocks exactly one full exchange, preserves attack costs and Focus gain, then allows damage again', () => {
  let state = fight()
  const defenderId = state.gladiators[1].id
  state.gladiators[0].focus = 0
  const stamina = state.gladiators[0].stamina
  state = accepted(declarePerfectGuard(state, defenderId))
  state = finish(attack(state, 'sword-calculated-strike'))
  expect(state.lastCombat).toMatchObject({ totalDamage: 0, perfectGuard: true, defeated: false })
  expect(state.lastCombat!.preventedDamage).toBeGreaterThan(0)
  expect(state.gladiators[1]).toMatchObject({ health: 30, focus: 6, perfectGuard: false })
  expect(state.gladiators[0]).toMatchObject({ stamina: stamina - 1, focus: 2 })
  expect(declarePerfectGuard(state, defenderId).ok).toBe(false)
  state = command(state, { type: 'advance', attackId: state.pendingAttack!.id }, 30000)
  expect(declarePerfectGuard(state, defenderId).ok).toBe(true)
  state = finish(attack(state))
  expect(state.lastCombat!.totalDamage).toBeGreaterThan(0)
  expect(state.gladiators[1].health).toBeLessThan(30)
})

it('consumes guard even on a miss and never protects an enemy from the guarded fighter’s own attack', () => {
  let state = fight()
  state = accepted(declarePerfectGuard(state, state.gladiators[0].id))
  state = accepted(declarePerfectGuard(state, state.gladiators[1].id))
  state = attack(state)
  const attackId = state.pendingAttack!.id
  state = command(state, { type: 'advance', attackId }, 10000)
  state = accepted(applyCombatCommand(state, { type: 'roll-attack', attackId }, null, 10000, { next: () => 0, int: () => 0 }))
  state = command(state, { type: 'finish-defense', attackId }, 14000)
  expect(state.lastCombat).toMatchObject({ totalDamage: 0, perfectGuard: true, preventedDamage: 0 })
  expect(state.gladiators[0].perfectGuard).toBe(true)
  expect(state.gladiators[1].perfectGuard).toBe(false)
})

it('does not block friendly damage and consumes protection on the legacy attack path too', () => {
  let state = fight()
  state = accepted(declarePerfectGuard(state, state.gladiators[1].id))
  const [a,b] = state.gladiators
  expect(resolveAttackRolls({ ...a, team: b.team }, b, []).perfectGuard).toBeUndefined()
  const next = accepted(applyIntent(state, { type: 'attack', attackerId: a.id, defenderId: b.id }, hits))
  expect(next.gladiators[1]).toMatchObject({ health: 30, perfectGuard: false })
  expect(next.lastCombat?.totalDamage).toBe(0)
})

it('opens a defender-only response window and spends Focus at reveal, before rolling', () => {
  let state = fight()
  const [a,b] = state.gladiators
  const commit = { type: 'commit' as const, attackerId: a.id, defenderId: b.id, abilityId: 'sword-slash' }
  expect(applyCombatCommand(state, commit, a.team, 0, hits).ok).toBe(false)
  state = command(state, { type: 'target', attackerId: a.id, defenderId: b.id })
  expect(state.attackDeclaration?.defenderReady).toBe(false)
  expect(applyCombatCommand(state, commit, a.team, 0, hits).ok).toBe(false)
  const pass = { type: 'pass-guard' as const, declarationId: state.attackDeclaration!.id }
  expect(applyCombatCommand(state, pass, a.team, 0, hits).ok).toBe(false)
  state = accepted(declarePerfectGuard(state, b.id, b.team))
  expect(state.gladiators[1].focus).toBe(10)
  expect(state.attackDeclaration?.defenderReady).toBe(true)
  state = command(state, commit)
  expect(state.gladiators[1]).toMatchObject({ focus: 5, perfectGuard: true, health: 30 })
  expect(state.pendingAttack?.rolls).toBeUndefined()
  expect(applyCombatCommand(state, commit, a.team, 0, hits).ok).toBe(false)
  state = finish(state)
  expect(state.gladiators[1]).toMatchObject({ focus: 6, perfectGuard: false, health: 30 })
})

it('passes for free, rejects late declarations, and rejects stale response IDs after canceling', () => {
  let state = fight()
  const [a,b] = state.gladiators
  state = command(state, { type: 'target', attackerId: a.id, defenderId: b.id })
  const id = state.attackDeclaration!.id
  state = command(state, { type: 'pass-guard', declarationId: id })
  expect(state.gladiators[1].focus).toBe(10)
  expect(declarePerfectGuard(state,b.id).ok).toBe(false)
  state = command(state, { type: 'cancel-target', declarationId: id })
  state = command(state, { type: 'target', attackerId: a.id, defenderId: b.id })
  expect(applyCombatCommand(state, { type: 'pass-guard', declarationId: id }, b.team, 0, hits).ok).toBe(false)
  state = accepted(declarePerfectGuard(state, b.id))
  state = command(state, { type: 'cancel-target', declarationId: state.attackDeclaration!.id })
  expect(state.gladiators[1]).toMatchObject({ focus: 10, perfectGuard: true })
  state = command(state, { type: 'target', attackerId: a.id, defenderId: b.id })
  expect(state.attackDeclaration?.defenderReady).toBe(true)
})
