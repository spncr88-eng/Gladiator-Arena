import { describe, expect, it } from 'vitest'
import { createChooseTacticState, isDeploymentHex, seatedTeams } from './index'

describe('createChooseTacticState', () => {
  it('lands in chooseTactic with fighters already on gate hexes', () => {
    const state = createChooseTacticState()
    expect(state.phase).toBe('chooseTactic')
    expect(state.deploymentConfirmed).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'])
    const seated = seatedTeams(state.gladiators)
    for (const g of state.gladiators) {
      expect(isDeploymentHex(g.team, g.position, undefined, seated)).toBe(true)
    }
  })
})
