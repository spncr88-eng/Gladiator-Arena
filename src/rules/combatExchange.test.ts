import { describe, expect, it } from 'vitest'
import { applyCombatCommand, type CombatCommand } from './combatExchange'
import { createInitialState } from './state'
import type { GameState } from './types'
import { createRng } from './rng'
import { COMBAT_RETURN_MS } from '../data/combatTiming'
import { COMBAT_TRAY_LIFT_MS } from './combatTrayLift'
import { combatTrayPoseAt, linkedTrayPairKey } from './combatTrayGlide'

function fight(armor = true) {
  const state = createInitialState(2), [a, b] = state.gladiators
  state.phase = 'activation'; state.playtest.combatPractice = true; state.activeGladiatorId = a.id
  state.gladiators = [{ ...a, weaponId: 'gladius', offhandWeaponId: 'gladius', stamina: 4, focus: 0, position: { q: 0, r: 0 } },
    { ...b, stamina: 4, health: 20, healthMax: 20, reactions: ['dodge-1'], armorPool: armor ? [{ color: 'wood', count: 2 }] : [], position: { q: 1, r: 0 } }]
  return state
}
function step(state: GameState, type: Exclude<CombatCommand['type'], 'commit' | 'choose-attack' | 'perfect-guard' | 'target' | 'pass-guard' | 'cancel-target' | 'move-trays' | 'release-trays' | 'select-die'>, now: number, actor: import('../data').TeamId | null = null) {
  return accepted(applyCombatCommand(state, { type, attackId: state.pendingAttack!.id }, actor, now, createRng(10)))
}
function accepted(result: ReturnType<typeof applyCombatCommand>) { if (!result.ok) throw Error(result.error); return result.state }
function start(state = fight()) {
  const [a,b] = state.gladiators
  return accepted(applyCombatCommand(state, { type: 'commit', attackerId: a.id, defenderId: b.id, abilityId: 'sword-calculated-strike' }, a.team, 0, createRng(1)))
}
describe('shared defense exchange', () => {
  it('Staggering Blow prevents Dodge only for this attack and still resolves armor, Stamina and Focus', () => {
    let state = fight()
    const [attacker, defender] = state.gladiators
    const choice = { type: 'choose-attack' as const, attackerId: attacker.id, defenderId: defender.id, abilityId: 'staggering-blow' }
    state = accepted(applyCombatCommand(state, choice, attacker.team, 0, createRng(1)))
    const attackId = state.pendingAttack!.id
    expect(state.pendingAttack!.exchange!.attackDice.map(die => die.color)).toEqual(['red', 'red', 'red'])
    state = step(step(state, 'advance', 4000), 'roll-attack', 4000)
    expect(applyCombatCommand(state, { type: 'begin-dodge', attackId }, defender.team, 6000, createRng(1)))
      .toMatchObject({ ok: false, error: 'Staggering Blow prevents reactions.' })
    state = step(state, 'roll-armor', 6000)
    state = step(state, 'finish-defense', 8000)
    expect(state.lastCombat?.armorRolls).toHaveLength(2)
    expect(state.gladiators[0]).toMatchObject({ stamina: 2, focus: 1 })
    expect(state.gladiators[1]).toMatchObject({ stamina: 4, focus: 1 })
    state = step(state, 'advance', 8000 + COMBAT_RETURN_MS)
    state = step(step(start(state), 'advance', 4000), 'roll-attack', 4000)
    expect(step(state, 'begin-dodge', 6000).pendingAttack!.exchange!.selection?.purpose).toBe('dodge')
  })
  it('rejects Staggering Blow after movement, out of melee range or short of Stamina', () => {
    const state = fight(), [attacker, defender] = state.gladiators
    const choose = () => applyCombatCommand(state, { type: 'choose-attack', attackerId: attacker.id, defenderId: defender.id,
      abilityId: 'staggering-blow' }, attacker.team, 0, createRng(1))
    state.hasMoved = true
    expect(choose().ok).toBe(false)
    state.hasMoved = false
    defender.position = { q: 2, r: 0 }
    expect(choose().ok).toBe(false)
    defender.position = { q: 1, r: 0 }
    attacker.stamina = 1
    expect(choose().ok).toBe(false)
  })
  it('keeps the final tray position in shared match memory after returning home', () => {
    let state = step(start(fight(false)), 'advance', 4000)
    const [a, b] = state.gladiators, attackId = state.pendingAttack!.id
    const pose = { x: 3, z: -1, yaw: .7 }
    state = accepted(applyCombatCommand(state, { type: 'move-trays', attackId, pose }, a.team, 4000, createRng()))
    state = step(state, 'roll-attack', 4000)
    state = step(state, 'finish-defense', 6000)
    expect(state.linkedTrayPlaces?.[linkedTrayPairKey(state, a.id, b.id)]).toEqual(pose)
    state = step(state, 'advance', 6000 + COMBAT_RETURN_MS)
    expect(state.pendingAttack).toBeNull()
    expect(state.linkedTrayPlaces?.[linkedTrayPairKey(state, b.id, a.id)]).toEqual(pose)
  })
  it('shares one coast, respects ownership, and freezes its current position on X or Roll', () => {
    let state = step(start(), 'advance', 4000)
    const attackId = state.pendingAttack!.id, [a, b] = state.gladiators
    const release = { type: 'release-trays' as const, attackId, pose: { x: 1, z: 2, yaw: .4 },
      glide: { originX: 99, originZ: 99, dirX: 1, dirZ: 0, distance: 2, duration: 1, exponent: 2, startedAt: 123 } }
    expect(applyCombatCommand(state, release, b.team, 4000, createRng()).ok).toBe(false)
    state = accepted(applyCombatCommand(state, release, a.team, 4000, createRng()))
    const exchange = state.pendingAttack!.exchange!
    expect(exchange.glide).toMatchObject({ originX: 1, originZ: 2, startedAt: 4 })
    const expected = combatTrayPoseAt(exchange, 4500)
    expect(expected.x).toBeCloseTo(2.75)
    for (const action of ['toggle-tray-lift', 'roll-attack'] as const) {
      const stopped = step(state, action, 4500, a.team).pendingAttack!.exchange!
      expect(stopped.glide).toBeUndefined()
      expect(stopped.pose).toEqual(expected)
      expect(combatTrayPoseAt(stopped, 9000)).toEqual(expected)
    }
    const lowered = step(state, 'toggle-tray-lift', 4500, a.team)
    const releasedOnTable = accepted(applyCombatCommand(lowered, release, a.team, 5500, createRng()))
    expect(releasedOnTable.pendingAttack!.exchange!.glide).toBeUndefined()
    expect(releasedOnTable.gladiators).toEqual(state.gladiators)
    const rolled = step(state, 'roll-attack', 4500, a.team)
    expect(applyCombatCommand(rolled, release, b.team, 6500, createRng()).ok).toBe(false)
  })
  it('shares X height without changing combat, and gives lowered trays time to rise on return', () => {
    let state = start(fight(false))
    const id = state.pendingAttack!.id, [a, b] = state.gladiators
    const toggle = { type: 'toggle-tray-lift' as const, attackId: id }
    expect(applyCombatCommand(state, toggle, a.team, 100, createRng()).ok).toBe(false)
    state = step(state, 'advance', 4001)
    const resources = structuredClone(state.gladiators)
    state = step(state, 'toggle-tray-lift', 4001, a.team)
    expect(state.pendingAttack!.exchange!.lift).toEqual({ from: 1, lowered: true, at: 4001 })
    expect(state.gladiators).toEqual(resources)
    state = step(state, 'toggle-tray-lift', 5001, a.team)
    expect(state.pendingAttack!.exchange!.lift).toEqual({ from: 0, lowered: false, at: 5001 })
    state = step(state, 'roll-attack', 6001, a.team)
    expect(applyCombatCommand(state, toggle, b.team, 6100, createRng()).ok).toBe(false)
    expect(applyCombatCommand(state, toggle, a.team, 8001, createRng()).ok).toBe(false)
    state = step(state, 'toggle-tray-lift', 8001, b.team)
    state = step(state, 'finish-defense', 9001, b.team)
    expect(state.linkedTrayPlaces?.[linkedTrayPairKey(state, a.id, b.id)]?.lowered).toBe(true)
    expect(state.pendingAttack!.exchange!.busyUntil).toBe(9001 + COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS)
    expect(applyCombatCommand(state, { type: 'advance', attackId: id }, null, 9001 + COMBAT_RETURN_MS, createRng()).ok).toBe(false)
    state = step(state, 'advance', 9001 + COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS)
    expect(state.pendingAttack).toBeNull()
  })
  it.each([true, false])('allows Dodge %s before armor, defers attack resources and damage, then returns', beforeArmor => {
    let state = start(), time = 4001
    expect(state.gladiators[0]).toMatchObject({ stamina: 4, focus: 0 })
    state = step(state, 'advance', time)
    state = step(state, 'roll-attack', time)
    time += 2000
    const initialDice = state.pendingAttack!.exchange!.attackDice
    if (!beforeArmor) { state = step(state, 'roll-armor', time); time += 2000 }
    state = step(state, 'begin-dodge', time)
    state = step(state, 'cancel-selection', time)
    expect(state.gladiators[1].stamina).toBe(4)
    state = step(state, 'begin-dodge', time)
    const id = initialDice[0].id
    state = accepted(applyCombatCommand(state, { type: 'select-die', attackId: state.pendingAttack!.id, dieId: id }, state.gladiators[1].team, time, { next: () => .9, int: (_min, max) => max }))
    expect(state.pendingAttack!.exchange!.attackDice[0].result!.symbol).toBe('critical')
    expect(state.pendingAttack!.exchange!.attackDice.slice(1)).toEqual(initialDice.slice(1))
    expect(state.gladiators[1].stamina).toBe(3)
    expect(state.gladiators[1].health).toBe(20)
    expect(state.gladiators[0]).toMatchObject({ stamina: 4, focus: 0 })
    time += 2000
    expect(applyCombatCommand(state, { type: 'begin-dodge', attackId: state.pendingAttack!.id }, null, time, createRng()).ok).toBe(false)
    if (beforeArmor) { state = step(state, 'roll-armor', time); time += 2000 }
    state = step(state, 'finish-defense', time)
    expect(state.gladiators[0]).toMatchObject({ stamina: 3, focus: 3 })
    expect(state.gladiators[1].focus).toBe(1)
    const damage = Math.max(0, state.lastCombat!.rolls.reduce((n,d) => n+d.damage,0) - state.lastCombat!.totalProtection!)
    expect(state.gladiators[1].health).toBe(20 - damage)
    expect(applyCombatCommand(state, { type: 'finish-defense', attackId: state.pendingAttack!.id }, null, time, createRng()).ok).toBe(false)
    state = step(state, 'advance', time + COMBAT_RETURN_MS)
    expect(state.pendingAttack).toBeNull()
    state = start(state)
    expect(state.pendingAttack!.exchange!.dodgeUsed).toBe(false)
    expect(state.round).toBe(1)
  })
  it('requires armor, owns each phase, locks trays after Roll, and rejects duplicate rolls', () => {
    let state = start()
    state = step(state, 'advance', 4001)
    const id = state.pendingAttack!.id, [a,b] = state.gladiators
    expect(applyCombatCommand(state, { type: 'roll-attack', attackId: id }, b.team, 4001, createRng()).ok).toBe(false)
    state = accepted(applyCombatCommand(state, { type: 'move-trays', attackId: id, pose: { x: 2, z: 1, yaw: .5 } }, a.team, 4001, createRng()))
    state = step(state, 'roll-attack', 4001, a.team)
    for (const type of ['roll-attack','finish-defense','roll-armor'] as const) expect(applyCombatCommand(state, { type, attackId: id }, a.team, 6001, createRng()).ok).toBe(false)
    expect(applyCombatCommand(state, { type: 'finish-defense', attackId: id }, b.team, 6001, createRng()).ok).toBe(false)
    expect(applyCombatCommand(state, { type: 'move-trays', attackId: id, pose: { x: 1, z: 1, yaw: 0 } }, b.team, 6001, createRng()).ok).toBe(false)
    state = step(state, 'roll-armor', 6001, b.team)
    expect(applyCombatCommand(state, { type: 'roll-armor', attackId: id }, b.team, 8001, createRng()).ok).toBe(false)
  })
  it('allows no-armor defense to finish, and excludes inactive dice from damage', () => {
    let state = step(step(start(fight(false)), 'advance', 4001), 'roll-attack', 4001)
    state.pendingAttack!.exchange!.attackDice.forEach(d => { d.active = false })
    state = step(state, 'finish-defense', 6001)
    expect(state.lastCombat!.totalDamage).toBe(0)
  })
  it.each(['no-stamina', 'no-card', 'invalid-die'] as const)('rejects invalid Dodge: %s', reason => {
    let state = step(step(start(), 'advance', 4001), 'roll-attack', 4001)
    if (reason === 'no-stamina') state.gladiators[1].stamina = 0
    if (reason === 'no-card') state.gladiators[1].reactions = []
    const id = state.pendingAttack!.id
    if (reason !== 'invalid-die') expect(applyCombatCommand(state, { type: 'begin-dodge', attackId: id }, null, 6001, createRng()).ok).toBe(false)
    else {
      state = step(state, 'begin-dodge', 6001)
      expect(applyCombatCommand(state, { type: 'select-die', attackId: id, dieId: 'bad' }, null, 6001, createRng()).ok).toBe(false)
      expect(state.gladiators[1].stamina).toBe(4)
    }
  })
})
