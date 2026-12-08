import { describe, expect, it } from 'vitest'
import { createInitialState, createMatchRng, legalMoves, type GameState, type Intent } from '../rules'
import { adjustManualResource, applyPlayIntent, resumeAutomation, type PlayMode } from './playMode'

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
  s = act(s, 'automated', { type: 'revealInitiative' })
  s = act(s, 'automated', { type: 'chooseInitiativeOrder', actFirst: true })
  return act(s, 'automated', { type: 'selectActivatingGladiator', gladiatorId: s.gladiators.find(g => g.team === s.actingTeam)!.id })
}
describe('play style switching', () => {
  it('starts manually and enters initiative without resetting pieces or health', () => {
    let s = createInitialState()
    const id = s.gladiators[0].id
    s = act(s, 'board', { type: 'place', gladiatorId: id, to: { q: 0, r: -2 } })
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
  it('blocks free placement and manual resource editing in automated mode', () => {
    const s = activated(), id = s.activeGladiatorId!
    expect(applyPlayIntent(s, 'automated', { type: 'place', gladiatorId: id, to: { q: 0, r: -3 } }, rng).ok).toBe(false)
    expect(adjustManualResource(s, 'automated', id, 'health', 1)).toBe(s)
    expect(applyPlayIntent(s, 'automated', { type: 'move', gladiatorId: id, to: { q: 99, r: 99 } }, rng).ok).toBe(false)
  })
  it('allows reviving a fighter manually after a match and starts a fresh turn flow', () => {
    let s = createInitialState(), id = s.gladiators[0].id
    s = resumeAutomation(adjustManualResource(s, 'board', id, 'health', 0))
    expect(s.phase).toBe('matchOver')
    s = adjustManualResource(s, 'board', id, 'health', 999)
    expect(s.gladiators[0].health).toBe(s.gladiators[0].healthMax)
    expect(s.gladiators[0].defeated).toBe(false)
    expect(resumeAutomation(s).phase).toBe('initiative')
  })
})
