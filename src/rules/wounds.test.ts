import { describe, expect, it } from 'vitest'
import { createInitialState } from './state'
import {
  applySacrifice,
  canSacrificeAttribute,
  legalSacrificeAttributes,
} from './wounds'

/** Legacy Rule of One helpers kept for a future defense layer. */
describe('Rule of One (legacy helpers)', () => {
  it('blocks dropping to zero until all attributes are at one', () => {
    const g = {
      ...createInitialState().gladiators[0]!,
      red: 2,
      black: 1,
      blue: 1,
    }
    expect(canSacrificeAttribute(g, 'red')).toBe(true)
    expect(canSacrificeAttribute(g, 'black')).toBe(false)

    const low = { ...g, red: 1, black: 1, blue: 1 }
    expect(legalSacrificeAttributes(low)).toEqual(['red', 'black', 'blue'])
    const dead = applySacrifice(low, 'red')
    expect(dead.red).toBe(0)
    expect(dead.defeated).toBe(true)
  })
})
