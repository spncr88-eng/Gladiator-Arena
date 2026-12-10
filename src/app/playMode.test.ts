import { describe, expect, it } from 'vitest'
import { createChooseTacticState, createDeploymentState, createInitialState, createMatchRng, legalDeploymentHexes, legalMoves, type GameState, type Intent } from '../rules'
import { ARENA_CONFIG } from '../data'
import { hexToWorld } from './scene/hexMath'
import { adjustManualResource, applyPlayIntent, attackAimedGladiator, chooseActivationOrder, commitFreePlacement, lockInitiationTactic, moveActiveGladiator, passActivation, resumeAutomation, type PlayMode } from './playMode'

const rng = createMatchRng(42)
function act(state: GameState, mode: PlayMode, intent: Intent) {
  const result = applyPlayIntent(state, mode, intent, rng)
  if (!result.ok) throw new Error(result.error)
  return result.state
}
function activated() {
  let s = resumeAutomation(createInitialState())
  const a = s.gladiators.find(g => g.team === 'A')!
  const b = s.gladiators.find(g => g.team === 'B')!
  s = act(s, 'automated', { type: 'lockTactic', gladiatorId: a.id, tacticId: 'tactic-haste' })
  s = act(s, 'automated', { type: 'lockTactic', gladiatorId: b.id, tacticId: 'tactic-sprint' })
  for (const g of s.gladiators) {
    if (!g.tacticId) s = act(s, 'automated', { type: 'lockTactic', gladiatorId: g.id, tacticId: 'tactic-walk' })
  }
  s = act(s, 'automated', { type: 'revealInitiative' })
  s = act(s, 'automated', { type: 'chooseInitiativeOrder', actFirst: true })
  return act(s, 'automated', { type: 'selectActivatingGladiator', gladiatorId: s.gladiators.find(g => g.team === s.actingTeam)!.id })
}
describe('play style switching', () => {
  it('starts manually and enters initiative without resetting pieces or health', () => {
    let s = createInitialState()
    const id = s.gladiators[0].id
    s = act(s, 'board', { type: 'place', gladiatorId: id, to: { q: -2, r: 1 } })
    s = adjustManualResource(s, 'board', id, 'health', 2)
    const automated = resumeAutomation(s)
    expect(automated.phase).toBe('initiative')
    expect(automated.gladiators).toBe(s.gladiators)
    expect(automated.playtest).toBe(s.playtest)
  })
  it('pauses turns, permits manual repositioning, and resumes spent movement intact', () => {
    let s = activated()
    const id = s.activeGladiatorId!
    s = act(s, 'automated', { type: 'move', gladiatorId: id, to: legalMoves(s, id)[0] })
    expect(applyPlayIntent(s, 'board', { type: 'endActivation' }, rng).ok).toBe(false)
    s = act(s, 'board', { type: 'place', gladiatorId: id, to: { q: 0, r: -3 } })
    const resumed = resumeAutomation(s)
    expect(resumed.activeGladiatorId).toBe(id)
    expect(resumed.hasMoved).toBe(true)
    expect(legalMoves(resumed, id)).toEqual([])
    expect(resumed.gladiators.find(g => g.id === id)!.position).toEqual({ q: 0, r: -3 })
  })
  it('lets the initiative winner choose first or second, then alternates turns', () => {
    let s = createChooseTacticState()
    const a = s.gladiators.find((g) => g.team === 'A')!
    const b = s.gladiators.find((g) => g.team === 'B')!
    const first = lockInitiationTactic(s, a.id, 'tactic-defensive-stance', rng)
    if (!first.ok) throw new Error(first.error)
    s = first.state
    expect(s.phase).toBe('chooseTactic')
    expect(s.gladiators.find((g) => g.id === b.id)!.tacticId).toBeNull()
    const second = lockInitiationTactic(s, b.id, 'tactic-counterattack', rng)
    if (!second.ok) throw new Error(second.error)
    s = second.state
    expect(s.phase).toBe('chooseTactic')
    for (const g of s.gladiators) {
      if (g.tacticId) continue
      const locked = lockInitiationTactic(s, g.id, 'tactic-walk', rng)
      if (!locked.ok) throw new Error(locked.error)
      s = locked.state
    }
    expect(s.phase).toBe('chooseOrder')
    expect(s.initiativeWinner).toBe('B')
    expect(s.actingFirst).toBeNull()
    expect(s.gladiators.every((g) => g.tacticRevealed)).toBe(true)

    const secondChoice = chooseActivationOrder(s, false, rng)
    if (!secondChoice.ok) throw new Error(secondChoice.error)
    s = secondChoice.state
    expect(s.actingFirst).toBe('A')
    expect(s.activeGladiatorId).toBe(a.id)

    const passed = passActivation(s, rng)
    if (!passed.ok) throw new Error(passed.error)
    s = passed.state
    expect(s.actingTeam).toBe('B')
    expect(s.activeGladiatorId).toBe(b.id)

    for (const team of ['C', 'D', 'E', 'F', 'G', 'H', 'I'] as const) {
      const step = passActivation(s, rng)
      if (!step.ok) throw new Error(step.error)
      s = step.state
      const fighter = s.gladiators.find((g) => g.team === team)!
      expect(s.actingTeam).toBe(team)
      expect(s.activeGladiatorId).toBe(fighter.id)
    }
    const done = passActivation(s, rng)
    if (!done.ok) throw new Error(done.error)
    expect(done.state.phase).toBe('betweenRound')
    expect(done.state.activatedIds).toEqual(
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map(
        (team) => s.gladiators.find((g) => g.team === team)!.id,
      ),
    )
  })
  it('lets the board choose who acts first after tactics are revealed', () => {
    let s = createChooseTacticState()
    const a = s.gladiators.find((g) => g.team === 'A')!
    const b = s.gladiators.find((g) => g.team === 'B')!
    s = act(s, 'board', { type: 'lockTactic', gladiatorId: a.id, tacticId: 'tactic-haste' })
    s = act(s, 'board', { type: 'lockTactic', gladiatorId: b.id, tacticId: 'tactic-walk' })
    for (const g of s.gladiators) {
      if (!g.tacticId) s = act(s, 'board', { type: 'lockTactic', gladiatorId: g.id, tacticId: 'tactic-walk' })
    }
    s = { ...s, phase: 'initiative' }
    s = act(s, 'board', { type: 'revealInitiative' })
    s = act(s, 'board', { type: 'chooseInitiativeOrder', actFirst: true })
    expect(s.actingFirst).toBe('A')
  })
  it('walks the acting gladiator onto the path destination', () => {
    let s = createInitialState()
    const a = s.gladiators.find((g) => g.team === 'A')!
    s = {
      ...s,
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: a.id,
      hasMoved: false,
      activatedIds: [],
    }
    const dest = { q: a.position.q + 1, r: a.position.r }
    const moved = moveActiveGladiator(s, dest, rng)
    if (!moved.ok) throw new Error(moved.error)
    expect(moved.state.gladiators.find((g) => g.id === a.id)!.position).toEqual(dest)
    expect(moved.state.hasMoved).toBe(true)
    expect(moveActiveGladiator(moved.state, dest, rng).ok).toBe(false)
  })
  it('passes the turn when a drag spends the move and nobody is in reach', () => {
    const base = createInitialState(2, ['A', 'B'])
    const s: GameState = {
      ...base,
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: 'gla-a1',
      hasMoved: false,
      hasAttacked: false,
      gladiators: base.gladiators.map((g) =>
        g.id === 'gla-a1' ? { ...g, position: { q: 0, r: 0 } } : { ...g, position: { q: 1, r: 0 } },
      ),
    }
    const [x, , z] = hexToWorld({ q: -1, r: 0 }, ARENA_CONFIG.hexSize)
    const away = commitFreePlacement(s, 'gla-a1', { x, z })
    expect(away.gladiators.find((g) => g.id === 'gla-a1')!.position).toEqual({ q: -1, r: 0 })
    expect(away.activeGladiatorId).toBe('gla-b1')
    expect(away.hasMoved).toBe(false)
    const [nx, , nz] = hexToWorld({ q: 1, r: -1 }, ARENA_CONFIG.hexSize)
    const beside = commitFreePlacement(s, 'gla-a1', { x: nx, z: nz })
    expect(beside.activeGladiatorId).toBe('gla-a1')
    expect(beside.hasMoved).toBe(true)
  })
  it('lets the board attack an aimed defender', () => {
    const base = createInitialState(2, ['A', 'B'])
    const s: GameState = {
      ...base,
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: 'gla-a1',
      hasMoved: false,
      hasAttacked: false,
      playtest: {
        ...base.playtest,
        redDiceCount: 0,
        blueDiceCount: 0,
        blackDiceCount: 0,
        greenDiceCount: 0,
      },
      gladiators: base.gladiators.map((g) =>
        g.id === 'gla-a1' ? { ...g, position: { q: 0, r: 0 } } : { ...g, position: { q: 1, r: 0 } },
      ),
    }
    expect(applyPlayIntent(s, 'board', { type: 'attack', attackerId: 'gla-a1', defenderId: 'gla-b1' }, rng).ok).toBe(false)
    const struck = attackAimedGladiator(s, 'gla-b1', rng)
    expect(struck.ok).toBe(true)
    if (!struck.ok) return
    expect(struck.state.hasAttacked).toBe(true)
    expect(struck.state.activeGladiatorId).toBe('gla-a1')
    expect(struck.state.lastCombat?.defenderId).toBe('gla-b1')
  })
  it('keeps the tactic choice when automation is turned on during initiation', () => {
    expect(resumeAutomation(createChooseTacticState()).phase).toBe('chooseTactic')
  })
  it('allows gate placement while automated combat is selected', () => {
    const s = createDeploymentState()
    const id = s.gladiators[0].id
    const hex = legalDeploymentHexes(s, id)[0]
    const result = applyPlayIntent(s, 'automated', { type: 'place', gladiatorId: id, to: hex }, rng)
    expect(result.ok).toBe(true)
  })
  it('blocks free placement and manual resource editing in automated mode', () => {
    const s = activated(), id = s.activeGladiatorId!
    expect(applyPlayIntent(s, 'automated', { type: 'place', gladiatorId: id, to: { q: 0, r: -3 } }, rng).ok).toBe(false)
    expect(adjustManualResource(s, 'automated', id, 'health', 1)).toBe(s)
    expect(applyPlayIntent(s, 'automated', { type: 'move', gladiatorId: id, to: { q: 99, r: 99 } }, rng).ok).toBe(false)
  })
  it('allows reviving a fighter manually after a match and starts a fresh turn flow', () => {
    let s = createInitialState(), id = s.gladiators[0].id
    for (const g of s.gladiators) {
      if (g.team === 'B') continue
      s = adjustManualResource(s, 'board', g.id, 'health', 0)
    }
    s = resumeAutomation(s)
    expect(s.phase).toBe('matchOver')
    s = adjustManualResource(s, 'board', id, 'health', 999)
    expect(s.gladiators[0].health).toBe(s.gladiators[0].healthMax)
    expect(s.gladiators[0].defeated).toBe(false)
    expect(resumeAutomation(s).phase).toBe('initiative')
  })
})
