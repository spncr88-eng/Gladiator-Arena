import { describe, expect, it } from 'vitest'
import { DEPLOYMENT_ZONE } from '../data'
import { applyIntent } from './intents'
import {
  canConfirmDeployment,
  deploymentHexes,
  deploymentHighlights,
  isDeploymentHex,
  legalDeploymentHexes,
} from './deployment'
import { createDeploymentState, createMatchRng } from './state'
import type { GameState } from './types'

function must(
  result: { ok: true; state: GameState } | { ok: false; error: string },
): GameState {
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('deployment zones', () => {
  it('gives each team two q-edge columns in front of the 3D gates', () => {
    const a = deploymentHexes('A')
    const b = deploymentHexes('B')
    expect(a.length).toBeGreaterThan(0)
    expect(b.length).toBeGreaterThan(0)
    expect(
      a.every((h) => h.q <= Math.min(...a.map((x) => x.q)) + (DEPLOYMENT_ZONE.depth - 1)),
    ).toBe(true)
    expect(
      b.every((h) => h.q >= Math.max(...b.map((x) => x.q)) - (DEPLOYMENT_ZONE.depth - 1)),
    ).toBe(true)
    expect(a.some((h) => b.some((x) => x.q === h.q && x.r === h.r))).toBe(false)
    // Gates are on ±X → axial q edges (not the r / left-right sides).
    expect(isDeploymentHex('A', { q: -4, r: 0 })).toBe(true)
    expect(isDeploymentHex('B', { q: 4, r: 0 })).toBe(true)
    expect(isDeploymentHex('A', { q: 0, r: -4 })).toBe(false)
    expect(isDeploymentHex('A', { q: 0, r: 0 })).toBe(false)
  })
})

describe('deployment phase intents', () => {
  it('places only inside the team zone, then locks when confirmed', () => {
    const rng = createMatchRng(7)
    let state = createDeploymentState()
    const a = state.gladiators.find((g) => g.team === 'A')!
    const b = state.gladiators.find((g) => g.team === 'B')!
    expect(state.phase).toBe('deployment')
    expect(deploymentHighlights(state).length).toBeGreaterThan(0)

    expect(
      applyIntent(state, { type: 'place', gladiatorId: a.id, to: { q: 0, r: 0 } }, rng).ok,
    ).toBe(false)

    const zoneA = legalDeploymentHexes(state, a.id)
    expect(zoneA.length).toBeGreaterThan(0)
    state = must(
      applyIntent(state, { type: 'place', gladiatorId: a.id, to: zoneA[0]! }, rng),
    )
    expect(canConfirmDeployment(state, 'A')).toBe(true)
    expect(
      applyIntent(state, { type: 'confirmDeployment', team: 'B' }, rng).ok,
    ).toBe(false)

    state = must(applyIntent(state, { type: 'confirmDeployment', team: 'A' }, rng))
    expect(state.deploymentConfirmed).toContain('A')
    expect(state.phase).toBe('deployment')
    expect(
      deploymentHighlights(state).every((h) => h.color === DEPLOYMENT_ZONE.colors.B),
    ).toBe(true)

    const zoneB = legalDeploymentHexes(state, b.id)
    state = must(
      applyIntent(state, { type: 'place', gladiatorId: b.id, to: zoneB[0]! }, rng),
    )
    state = must(applyIntent(state, { type: 'confirmDeployment', team: 'B' }, rng))
    expect(state.phase).toBe('chooseTactic')
    expect(state.deploymentConfirmed).toEqual(['A', 'B'])
    expect(deploymentHighlights(state)).toEqual([])
  })

  it('rejects moves after a team locks', () => {
    const rng = createMatchRng(3)
    let state = createDeploymentState()
    const a = state.gladiators.find((g) => g.team === 'A')!
    const hexes = legalDeploymentHexes(state, a.id)
    state = must(
      applyIntent(state, { type: 'place', gladiatorId: a.id, to: hexes[0]! }, rng),
    )
    state = must(applyIntent(state, { type: 'confirmDeployment', team: 'A' }, rng))
    expect(
      applyIntent(state, { type: 'place', gladiatorId: a.id, to: hexes[1]! }, rng).ok,
    ).toBe(false)
  })
})
