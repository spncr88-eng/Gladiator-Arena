import { describe, expect, it } from 'vitest'
import {
  applyIntent,
  createDeploymentState,
  createMatchRng,
  legalDeploymentHexes,
  type GameState,
} from '../../rules'
import {
  colorForTeam,
  playerGladiator,
  tacticDropWorld,
  tacticHexInFront,
  teamForPlayer,
} from './tacticPlacement'

function must(
  result: { ok: true; state: GameState } | { ok: false; error: string },
): GameState {
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('tacticPlacement', () => {
  it('maps seat colors to combat teams', () => {
    expect(teamForPlayer('A')).toBe('A')
    expect(teamForPlayer('B')).toBe('B')
    expect(teamForPlayer('C')).toBe('C')
    expect(teamForPlayer('D')).toBe('D')
    expect(colorForTeam('A')).toBe('red')
    expect(colorForTeam('B')).toBe('blue')
    expect(colorForTeam('C')).toBe('yellow')
    expect(colorForTeam('D')).toBe('green')
  })

  it('drops a face-down hex in front of the fighter, never on a gladiator', () => {
    const rng = createMatchRng(7)
    let state = createDeploymentState()
    const a = state.gladiators.find((g) => g.team === 'A')!
    const b = state.gladiators.find((g) => g.team === 'B')!

    const zoneA = legalDeploymentHexes(state, a.id)
    const westFront = zoneA.find((h) => h.q === -3 && h.r === 0) ?? zoneA[0]!
    state = must(applyIntent(state, { type: 'place', gladiatorId: a.id, to: westFront }, rng))

    const zoneB = legalDeploymentHexes(state, b.id)
    const eastFront = zoneB.find((h) => h.q === 3 && h.r === 0) ?? zoneB[0]!
    state = must(applyIntent(state, { type: 'place', gladiatorId: b.id, to: eastFront }, rng))

    const placedA = state.gladiators.find((g) => g.id === a.id)!
    const hex = tacticHexInFront(state, a.id)!
    expect(hex).toBeTruthy()
    expect(hex).not.toEqual(placedA.position)
    expect(hex).not.toEqual(state.gladiators.find((g) => g.id === b.id)!.position)
    // Toward arena center from team A (west → higher q).
    expect(hex.q).toBeGreaterThan(placedA.position.q)

    const drop = tacticDropWorld(state, a.id)!
    expect(drop.hex).toEqual(hex)
    expect(Number.isFinite(drop.x)).toBe(true)
    expect(Number.isFinite(drop.z)).toBe(true)

    const owned = playerGladiator(state, 'D')
    expect(owned?.id).toBe(state.gladiators.find((g) => g.team === 'D')!.id)
  })
})
