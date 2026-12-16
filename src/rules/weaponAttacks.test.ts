import { describe, expect, it } from 'vitest'
import { createInitialState } from './state'
import { applyIntent } from './intents'
import { createRng } from './rng'
import { availableWeaponAttacks, equippedAttackPool, weaponAttackUnavailable } from './weaponAttacks'
import type { GameState } from './types'

export function swordFight(stamina = 4, offhand = 'shield'): GameState {
  const state = createInitialState(2)
  const [a, b] = state.gladiators
  return { ...state, phase: 'activation', activeGladiatorId: a.id, actingTeam: a.team,
    gladiators: [{ ...a, weaponId: 'gladius', offhandWeaponId: offhand, stamina, focus: 0, focusMax: 10, position: { q: 0, r: 0 } },
      { ...b, position: { q: 1, r: 0 } }] }
}
function commit(state: GameState, abilityId = 'sword-calculated-strike') {
  return applyIntent(state, { type: 'commitWeaponAttack', attackerId: state.gladiators[0].id, defenderId: state.gladiators[1].id, abilityId }, createRng(1))
}
function accepted(result: ReturnType<typeof applyIntent>) {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('weapon attack transaction', () => {
  it('allows a sword in either legal hand but not behind a two-handed weapon', () => {
    const state = swordFight(4, 'gladius')
    state.gladiators[0].weaponId = 'mace'
    expect(availableWeaponAttacks(state.gladiators[0]).map(ability => ability.name)).toEqual(['Slash', 'Calculated Strike', 'Groundbreaker', 'Staggering Blow'])
    expect(accepted(commit(state)).gladiators[0].focus).toBe(0)
    state.gladiators[0].weaponId = 'greatsword'
    expect(commit(state).ok).toBe(false)
  })
  it('Slash stays available at zero stamina and uses equipment, ignoring playtest dice overrides', () => {
    const state = swordFight(0)
    state.playtest.redDiceCount = 8
    const next = accepted(commit(state, 'sword-slash'))
    expect(next.gladiators[0].stamina).toBe(0)
    expect(next.gladiators[0].focus).toBe(0)
    expect(next.pendingAttack?.pool).toEqual([{ color: 'black', count: 3 }])
    expect(next.gladiators[1].health).toBe(state.gladiators[1].health)
  })
  it.each([['shield', 2], ['dagger', 2], ['gladius', 3]])('Calculated Strike with %s grants %i Focus at resolution, even on a miss', (offhand, gain) => {
    const start = swordFight(4, offhand)
    let next = accepted(commit(start))
    expect(next.gladiators[0]).toMatchObject({ stamina: 4, focus: 0 })
    expect(commit(next).ok).toBe(false)
    const id = next.pendingAttack!.id
    const blankRng = { next: () => 0, int: () => 0 }
    next = accepted(applyIntent(next, { type: 'rollWeaponAttack', attackId: id }, blankRng))
    expect(applyIntent(next, { type: 'rollWeaponAttack', attackId: id }, blankRng).ok).toBe(false)
    next = accepted(applyIntent(next, { type: 'resolveCommittedAttack', attackId: id }, blankRng))
    expect(next.lastCombat?.totalDamage).toBe(0)
    expect(next.gladiators[0]).toMatchObject({ stamina: 3, focus: gain })
    expect(applyIntent(next, { type: 'resolveCommittedAttack', attackId: id }, blankRng).ok).toBe(false)
    next = accepted(applyIntent(next, { type: 'finishWeaponAttack', attackId: id }, blankRng))
    expect(next.pendingAttack).toBeNull()
    expect(next.gladiators[0].focus).toBe(gain)
  })
  it('caps Focus at the individual maximum', () => {
    const state = swordFight(1, 'gladius')
    state.gladiators[0].focus = 5
    state.gladiators[0].focusMax = 6
    let next = accepted(commit(state))
    next = accepted(applyIntent(next, { type: 'rollWeaponAttack', attackId: next.pendingAttack!.id }, createRng(3)))
    next = accepted(applyIntent(next, { type: 'resolveCommittedAttack', attackId: next.pendingAttack!.id }, createRng(3)))
    expect(next.gladiators[0]).toMatchObject({ stamina: 0, focus: 6 })
  })
  it('rejects insufficient stamina without spending resources or rolling', () => {
    const state = swordFight(0), before = structuredClone(state)
    expect(commit(state)).toMatchObject({ ok: false, error: expect.stringContaining('Stamina') })
    expect(state).toEqual(before)
  })
  it.each(['far', 'ally', 'dead-target', 'dead-attacker', 'wrong-weapon', 'wrong-turn', 'unknown'] as const)('validates %s in the rules', invalid => {
    const state = swordFight()
    if (invalid === 'far') state.gladiators[1].position = { q: 2, r: 0 }
    if (invalid === 'ally') state.gladiators[1].team = state.gladiators[0].team
    if (invalid === 'dead-target') state.gladiators[1].defeated = true
    if (invalid === 'dead-attacker') state.gladiators[0].defeated = true
    if (invalid === 'wrong-weapon') state.gladiators[0].weaponId = 'greatsword'
    if (invalid === 'wrong-turn') state.activeGladiatorId = state.gladiators[1].id
    expect(commit(state, invalid === 'unknown' ? 'unknown' : 'sword-calculated-strike').ok).toBe(false)
  })
  it('resolves saved dice once, blocks early return and movement, and ends a lethal attack after returning', () => {
    const start = swordFight()
    start.gladiators[1].health = 3
    let state = accepted(commit(start, 'sword-slash'))
    const id = state.pendingAttack!.id, rng = createRng(8)
    expect(applyIntent(state, { type: 'finishWeaponAttack', attackId: id }, rng).ok).toBe(false)
    expect(applyIntent(state, { type: 'move', gladiatorId: state.gladiators[0].id, to: { q: 0, r: 1 } }, rng).ok).toBe(false)
    state = accepted(applyIntent(state, { type: 'rollWeaponAttack', attackId: id }, { next: () => .8, int: () => 6 }))
    const rolls = state.pendingAttack!.rolls!
    state = accepted(applyIntent(state, { type: 'resolveCommittedAttack', attackId: id }, rng))
    expect(state.lastCombat!.rolls).toEqual(rolls)
    expect(state.gladiators[1].health).toBe(Math.max(0, 3 - rolls.reduce((sum, die) => sum + die.damage, 0)))
    expect(state.phase).toBe('activation')
    state = accepted(applyIntent(state, { type: 'finishWeaponAttack', attackId: id }, rng))
    expect(state.phase).toBe('matchOver')
  })
  it.each(['mace', 'dagger', 'axe', 'greatsword', 'war-hammer', 'spear', 'trident'])('preserves a standard attack for %s', weapon => {
    const state = swordFight()
    state.gladiators[0].weaponId = weapon
    const abilities = availableWeaponAttacks(state.gladiators[0])
    expect(abilities.map(ability => ability.id)).toEqual(['standard-attack', 'groundbreaker', 'staggering-blow'])
    expect(weaponAttackUnavailable(state, state.gladiators[0].id, state.gladiators[1].id, abilities[0].id)).toBeNull()
    expect(accepted(commit(state, abilities[0].id)).pendingAttack!.pool).toEqual(equippedAttackPool(state.gladiators[0]))
  })
})
