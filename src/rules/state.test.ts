import { describe, expect, it } from 'vitest'
import { createInitialState, selectGladiator } from './state'

describe('createInitialState', () => {
  it('seeds one gladiator of each color with HP 10 and stamina 4', () => {
    const state = createInitialState()
    expect(state.gladiators).toHaveLength(9)
    expect(state.selectedId).toBeNull()
    expect(state.phase).toBe('table')
    expect(state.gladiators.every((g) => g.stamina === 4)).toBe(true)
    expect(state.gladiators.every((g) => g.staminaMax === 4)).toBe(true)
    expect(state.gladiators.every((g) => g.health === 10)).toBe(true)
    expect(state.gladiators.every((g) => g.healthMax === 10)).toBe(true)
    expect(state.gladiators.every((g) => g.weaponId === 'test-heavy')).toBe(
      true,
    )
    expect(state.playtest.redDistribution).toBe('E')
    expect(state.playtest.blueDiceCount).toBe(0)
  })

  it('seats only the first colors when a player count is chosen', () => {
    const state = createInitialState(2)
    expect(state.gladiators.map((g) => g.team)).toEqual(['A', 'B'])
    expect(createInitialState(1).gladiators).toHaveLength(2)
    expect(createInitialState(40).gladiators).toHaveLength(9)
  })

  it('can seat any two colors for the standard 2-team gates', () => {
    expect(createInitialState(2, ['C', 'D']).gladiators.map((g) => g.team)).toEqual(['C', 'D'])
    expect(createInitialState(2, ['A', 'E']).gladiators.map((g) => g.team)).toEqual(['A', 'E'])
  })
})

describe('selectGladiator', () => {
  it('selects and toggles off', () => {
    const state = createInitialState()
    const id = state.gladiators[0]!.id
    const selected = selectGladiator(state, id)
    expect(selected.selectedId).toBe(id)
    const cleared = selectGladiator(selected, id)
    expect(cleared.selectedId).toBeNull()
  })
})
