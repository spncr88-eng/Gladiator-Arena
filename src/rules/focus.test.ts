import { describe, expect, it } from 'vitest'
import { FOCUS_CONFIG } from '../data/focus'
import { PERFECT_GUARD } from '../data/perfectGuard'
import { WEAPON_ATTACKS } from '../data/weaponAttacks'
import { applyCombatCommand, type CombatCommand } from './combatExchange'
import { applyIntent, type IntentResult } from './intents'
import { declarePerfectGuard } from './perfectGuard'
import { createInitialState } from './state'
import { beginNextRound } from './turn'
import { attackFocusGain, resolveCommittedAttack } from './weaponAttacks'
import type { GameState } from './types'

const hit = { next: () => .8, int: () => 6 }
const miss = { next: () => 0, int: () => 0 }
function accepted(result: IntentResult) { if (!result.ok) throw Error(result.error); return result.state }
function fight(): GameState {
  const state = createInitialState(3)
  return { ...state, phase: 'activation', activeGladiatorId: state.gladiators[0].id,
    actingTeam: state.gladiators[0].team, playtest: { ...state.playtest, combatPractice: true },
    gladiators: state.gladiators.map((g, i) => ({ ...g, weaponId: 'gladius', offhandWeaponId: null,
      health: 100, healthMax: 100, armorPool: [], position: { q: i, r: 0 } })) }
}
function command(state: GameState, action: CombatCommand, now = 0, rng = hit) {
  return accepted(applyCombatCommand(state, action, null, now, rng))
}
function start(state: GameState, abilityId = 'sword-slash', attackerIndex = 0) {
  const attackerId = state.gladiators[attackerIndex].id, defenderId = state.gladiators[1].id
  state = command(state, { type: 'target', attackerId, defenderId })
  if (!state.attackDeclaration!.defenderReady) state = command(state, { type: 'pass-guard', declarationId: state.attackDeclaration!.id })
  state = command(state, { type: 'commit', attackerId, defenderId, abilityId })
  return command(state, { type: 'advance', attackId: state.pendingAttack!.id }, 10000)
}
function roll(state: GameState, rng = hit) {
  return command(state, { type: 'roll-attack', attackId: state.pendingAttack!.id }, 10000, rng)
}
function finish(state: GameState) {
  return command(state, { type: 'finish-defense', attackId: state.pendingAttack!.id }, 15000)
}
function release(state: GameState) {
  return command(state, { type: 'advance', attackId: state.pendingAttack!.id }, 30000)
}

describe('combat Focus', () => {
  it('starts all fighters at zero with the configured capacity and costs', () => {
    expect(createInitialState().gladiators.every(g => g.focus === 0 && g.focusMax === 10)).toBe(true)
    expect(PERFECT_GUARD.focusCost).toBe(5)
    expect(FOCUS_CONFIG.costs.ultimateTarget).toBe(10)
  })

  it.each(['hit', 'miss', 'armor-blocked'] as const)('awards exactly one to both fighters after a %s, not per die', outcome => {
    let state = fight()
    if (outcome === 'armor-blocked') state.gladiators[1].armorPool = [{ color: 'gold', count: 8 }]
    state = roll(start(state), outcome === 'miss' ? miss : hit)
    expect(state.gladiators.map(g => g.focus)).toEqual([0, 0, 0])
    expect(state.focusEvent).toBeUndefined()
    if (outcome === 'armor-blocked') {
      state = command(state, { type: 'roll-armor', attackId: state.pendingAttack!.id }, 12000, { next: () => .5, int: () => 4 })
      expect(state.gladiators.map(g => g.focus)).toEqual([0, 0, 0])
    }
    state = finish(state)
    expect(state.lastCombat!.totalDamage)[outcome === 'hit' ? 'toBeGreaterThan' : 'toBe'](0)
    expect(state.gladiators.map(g => g.focus)).toEqual([1, 1, 0])
    expect(state.focusEvent).toMatchObject({ attackId: state.pendingAttack!.id, timing: 'resolution', changes: [
      { reason: 'attacking', before: 0, after: 1, delta: 1 },
      { reason: 'defending', before: 0, after: 1, delta: 1 },
    ] })
    expect(state.lastCombat!.focusChanges).toEqual(state.focusEvent!.changes)
    expect(state.diceEvent).toMatchObject({ kind: 'combat', focusChanges: state.focusEvent!.changes })
    const id = state.pendingAttack!.id
    expect(resolveCommittedAttack(state, id, hit).ok).toBe(false)
    expect(applyCombatCommand(state, { type: 'finish-defense', attackId: id }, null, 30000, hit).ok).toBe(false)
    state = release(state)
    expect(state.gladiators.map(g => g.focus)).toEqual([1, 1, 0])
    expect(resolveCommittedAttack(state, id, hit).ok).toBe(false)
  })

  it.each([[null, 2], ['gladius', 3]] as const)('adds only the explicit Calculated Strike bonus with offhand %s', (offhand, total) => {
    const state = fight()
    state.gladiators[0].offhandWeaponId = offhand
    const next = finish(roll(start(state, 'sword-calculated-strike'), miss))
    expect(next.gladiators.map(g => g.focus)).toEqual([total, 1, 0])
    expect(next.focusEvent!.changes.find(change => change.reason === 'ability')).toMatchObject({ delta: total - 1, abilityId: 'sword-calculated-strike' })
    expect(attackFocusGain(state.gladiators[0], { ...WEAPON_ATTACKS[1], effects: [], dualWield: undefined })).toBe(0)
  })

  it('awards the defender for each separate incoming attack from different enemies', () => {
    let state = release(finish(roll(start(fight()), miss)))
    state = { ...state, activeGladiatorId: state.gladiators[2].id, actingTeam: state.gladiators[2].team }
    state = release(finish(roll(start(state, 'sword-slash', 2), miss)))
    expect(state.gladiators.map(g => g.focus)).toEqual([1, 2, 1])
  })

  it('caps both awards at ten and exposes actual versus requested gains', () => {
    const state = fight()
    state.gladiators[0].focus = 9; state.gladiators[0].offhandWeaponId = 'gladius'
    state.gladiators[1].focus = 10
    const next = finish(roll(start(state, 'sword-calculated-strike'), miss))
    expect(next.gladiators.map(g => g.focus)).toEqual([10, 10, 0])
    expect(next.focusEvent!.changes.map(({ reason, delta, requestedDelta }) => ({ reason, delta, requestedDelta }))).toEqual([
      { reason: 'attacking', delta: 1, requestedDelta: 1 },
      { reason: 'ability', delta: 0, requestedDelta: 2 },
      { reason: 'defending', delta: 0, requestedDelta: 1 },
    ])
  })

  it('cannot spend incoming Focus on that same attack, but can reserve it for the next', () => {
    let state = fight()
    const defenderId = state.gladiators[1].id
    state.gladiators[1].focus = 4
    expect(declarePerfectGuard(state, defenderId).ok).toBe(false)
    state = roll(start(state), miss)
    expect(state.gladiators[1].focus).toBe(4)
    expect(declarePerfectGuard(state, defenderId).ok).toBe(false)
    state = finish(state)
    expect(state.gladiators[1].focus).toBe(5)
    expect(declarePerfectGuard(state, defenderId).ok).toBe(false)
    state = accepted(declarePerfectGuard(release(state), defenderId))
    expect(state.gladiators[1].focus).toBe(5)
    state = start(state)
    expect(state.gladiators[1].focus).toBe(0)
    expect(state.focusEvent).toMatchObject({ timing: 'reveal', changes: [{ reason: 'ability-cost', delta: -5, abilityId: 'perfect-guard' }] })
    const next = finish(roll(state))
    expect(next.lastCombat).toMatchObject({ perfectGuard: true, totalDamage: 0 })
    expect(next.gladiators[1].focus).toBe(1)
    expect(next.focusEvent!.id).not.toBe(state.focusEvent!.id)
  })

  it('preserves Focus through movement, ending turns, and the next round', () => {
    let state = fight()
    state.playtest.combatPractice = false
    state.gladiators[0].focus = 3; state.gladiators[1].focus = 4
    state = accepted(applyIntent(state, { type: 'move', gladiatorId: state.gladiators[0].id, to: { q: 0, r: 1 } }, hit))
    expect(state.gladiators.map(g => g.focus)).toEqual([3, 4, 0])
    if (state.activeGladiatorId) state = accepted(applyIntent(state, { type: 'endActivation' }, hit))
    expect(state.gladiators.map(g => g.focus)).toEqual([3, 4, 0])
    expect(beginNextRound(state).gladiators.map(g => g.focus)).toEqual([3, 4, 0])
  })

  it('awards the same base Focus on the legacy instant attack path', () => {
    const state = fight()
    const next = accepted(applyIntent(state, { type: 'attack', attackerId: state.gladiators[0].id, defenderId: state.gladiators[1].id }, miss))
    expect(next.gladiators.map(g => g.focus)).toEqual([1, 1, 0])
    expect(next.lastCombat!.focusChanges).toHaveLength(2)
  })
})
