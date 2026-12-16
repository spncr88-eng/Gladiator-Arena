import { describe, expect, it, vi } from 'vitest'
import { applyIntent, type IntentResult } from './intents'
import { legalDeploymentHexes } from './deployment'
import { createInitialState, createMatchRng } from './state'
import { resolveTacticInitiative } from './initiative'
import { chooseActivationOrder, lockInitiationTactic, moveActiveGladiator, passActivation } from '../app/playMode'
import { applyCombatCommand } from './combatExchange'
import type { GameState } from './types'
import { beginNextRound } from './turn'
import { createMovementPhaseState } from '../app/matchPhaseJump'

function must(result: IntentResult): GameState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}
const rng = createMatchRng(23)

describe('connected match phases', () => {
  it('keeps the movement jump connected to combat', () => {
    const state = createMovementPhaseState(undefined, 2, ['A', 'D'])
    expect(state.phase).toBe('activation')
    expect(state.activeGladiatorId).toBeTruthy()
    expect(state.hasAttacked).toBe(false)
    expect(state.playtest.freeMovement).toBeFalsy()
  })
  it('waits for two independent acknowledgements at both handoffs, then starts the chosen player', () => {
    let state: GameState = { ...createInitialState(2, ['A', 'D']), phase: 'equipment', seatOrder: ['D', 'A'] }
    state = must(applyIntent(state, { type: 'readyForDeployment', team: 'D' }, rng))
    state = must(applyIntent(state, { type: 'readyForDeployment', team: 'D' }, rng))
    expect(state.phase).toBe('equipment')
    expect(state.phaseReady).toEqual(['D'])
    expect(applyIntent(state, { type: 'readyForDeployment', team: 'B' }, rng).ok).toBe(false)
    state = must(applyIntent(state, { type: 'readyForDeployment', team: 'A' }, rng))
    expect(state.phase).toBe('deployment')
    expect(state.phaseReady).toEqual([])
    for (const g of state.gladiators) {
      state = must(applyIntent(state, { type: 'place', gladiatorId: g.id, to: legalDeploymentHexes(state, g.id)[0] }, rng))
      state = must(applyIntent(state, { type: 'confirmDeployment', team: g.team }, rng))
    }
    expect(state.phase).toBe('deployed')
    const positions = state.gladiators.map(g => g.position)
    expect(applyIntent(state, { type: 'readyForDeployment', team: 'A' }, rng).ok).toBe(false)
    state = must(applyIntent(state, { type: 'readyForInitiation', team: 'A' }, rng))
    expect(state.phase).toBe('deployed')
    state = must(applyIntent(state, { type: 'readyForInitiation', team: 'D' }, rng))
    expect(state.phase).toBe('chooseTactic')
    expect(state.gladiators.map(g => g.position)).toEqual(positions)
    const green = state.gladiators.find(g => g.team === 'D')!, red = state.gladiators.find(g => g.team === 'A')!
    state = must(lockInitiationTactic(state, green.id, 'tactic-haste', rng))
    expect(state.phase).toBe('chooseTactic')
    state = must(lockInitiationTactic(state, red.id, 'tactic-walk', rng))
    expect(state.initiativeWinner).toBe('D')
    const first = must(chooseActivationOrder(state, true, rng))
    expect(first.activeGladiatorId).toBe(green.id)
    state = must(chooseActivationOrder(state, false, rng))
    expect(state.actingTeam).toBe('A')
    expect(state.activeGladiatorId).toBe(red.id)
    state = must(passActivation(state, rng))
    expect(state.activeGladiatorId).toBe(green.id)
    state = must(passActivation(state, rng))
    expect(state.phase).toBe('betweenRound')
    state = beginNextRound(state)
    expect(state.phase).toBe('chooseTactic')
    expect(state.gladiators.every(g => !g.tacticId && !g.tacticRevealed)).toBe(true)
  })

  it('breaks equal cards using current stamina and only flips a coin if stamina also ties', () => {
    const random = { next: vi.fn(), int: vi.fn(() => 0) }
    const state = createInitialState(2, ['A', 'D'])
    state.gladiators = state.gladiators.map(g => ({ ...g, tacticId: 'tactic-walk', stamina: g.team === 'D' ? 3 : 1 }))
    expect(resolveTacticInitiative(state, random)).toMatchObject({ ok: true, winner: 'D' })
    expect(random.int).not.toHaveBeenCalled()
    state.gladiators = state.gladiators.map(g => ({ ...g, stamina: 2 }))
    expect(resolveTacticInitiative(state, random)).toMatchObject({ ok: true, winner: 'A' })
    expect(random.int).toHaveBeenCalledWith(0, 1)
    random.int.mockReturnValue(1)
    expect(resolveTacticInitiative(state, random)).toMatchObject({ ok: true, winner: 'D' })
  })

  it('holds the attacker through resolution, then advances to the other player', () => {
    const base = createMovementPhaseState(undefined, 2, ['A', 'D'])
    const [a, d] = base.gladiators
    let state: GameState = { ...base, gladiators: [{ ...a, position: { q: 0, r: 0 }, weaponId: 'gladius', stamina: 4 },
      { ...d, position: { q: 2, r: 0 }, focus: 0, health: 100, healthMax: 100 }] }
    state = must(moveActiveGladiator(state, { q: 1, r: 0 }, rng))
    state = must(applyCombatCommand(state, { type: 'target', attackerId: a.id, defenderId: d.id }, a.team, 0, rng))
    expect(moveActiveGladiator(state, { q: 0, r: 0 }, rng).ok).toBe(false)
    state = must(applyIntent(state, { type: 'commitWeaponAttack', attackerId: a.id, defenderId: d.id, abilityId: 'sword-slash' }, rng))
    const attackId = state.pendingAttack!.id
    state = must(applyIntent(state, { type: 'rollWeaponAttack', attackId }, rng))
    state = must(applyIntent(state, { type: 'resolveCommittedAttack', attackId }, rng))
    expect(state.activeGladiatorId).toBe(a.id)
    expect(state.pendingAttack?.resolved).toBe(true)
    state = must(applyIntent(state, { type: 'finishWeaponAttack', attackId }, rng))
    expect(state.pendingAttack).toBeNull()
    expect(state.activeGladiatorId).toBe(d.id)
    expect(state.activatedIds).toContain(a.id)
  })

  it('preserves the optional ranged attack after movement and allows passing it', () => {
    const base = createInitialState(2, ['A', 'D'])
    const [a, d] = base.gladiators
    let state: GameState = { ...base, phase: 'activation', actingTeam: a.team, actingFirst: a.team, activeGladiatorId: a.id,
      gladiators: [{ ...a, position: { q: 0, r: 0 } }, { ...d, position: { q: 3, r: 0 } }] }
    state = must(moveActiveGladiator(state, { q: 1, r: 0 }, rng))
    expect(state.activeGladiatorId).toBe(a.id)
    expect(state.hasMoved).toBe(true)
    state = must(applyCombatCommand(state, { type: 'target', attackerId: a.id, defenderId: d.id }, a.team, 0, rng))
    expect(state.attackDeclaration?.defenderId).toBe(d.id)
    state = must(applyCombatCommand(state, { type: 'cancel-target', declarationId: state.attackDeclaration!.id }, a.team, 0, rng))
    state = must(passActivation(state, rng))
    expect(state.activeGladiatorId).toBe(d.id)
  })
})
