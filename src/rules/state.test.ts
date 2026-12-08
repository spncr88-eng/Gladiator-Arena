import { describe, expect, it } from 'vitest'
import { createInitialState, selectGladiator } from './state'

describe('createInitialState', () => {
  it('seeds two gladiators with HP 6 and stamina 4', () => {
    const state = createInitialState()
    expect(state.gladiators).toHaveLength(2)
    expect(state.selectedId).toBeNull()
    expect(state.phase).toBe('table')
    expect(state.gladiators.every((g) => g.stamina === 4)).toBe(true)
    expect(state.gladiators.every((g) => g.staminaMax === 4)).toBe(true)
    expect(state.gladiators.every((g) => g.health === 6)).toBe(true)
    expect(state.gladiators.every((g) => g.healthMax === 6)).toBe(true)
    expect(state.gladiators.every((g) => g.weaponId === 'test-heavy')).toBe(
      true,
    )
    expect(state.playtest.redDistribution).toBe('E')
    expect(state.playtest.blueDiceCount).toBe(0)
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
