import { describe, expect, it } from 'vitest'
import { createChooseTacticState, isDeploymentHex } from './index'

describe('createChooseTacticState', () => {
  it('lands in chooseTactic with fighters already on gate hexes', () => {
    const state = createChooseTacticState()
    expect(state.phase).toBe('chooseTactic')
    expect(state.deploymentConfirmed).toEqual(['A', 'B'])
    for (const g of state.gladiators) {
      expect(isDeploymentHex(g.team, g.position)).toBe(true)
    }
  })
})
