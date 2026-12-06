import { describe, expect, it } from 'vitest'
import { BY_ID } from './componentCatalog'
import { characterSheet, staminaFromComponents } from './characterSheet'
import { defaults, sanitizeSettings } from './layout'

describe('character stamina capacity', () => {
  it('starts with the selected character capacity, not the generic six-cube preview', () => {
    expect(characterSheet(defaults('hero')).stamina).toEqual({ base: 4, equipment: 0, conditioning: 0, max: 4, current: 4 })
  })
  it('adds capacity training while Focus and Strength do not add stamina', () => {
    const s = sanitizeSettings('hero', { training: ['training-max-stamina', 'training-focus', 'training-strength'] })
    expect(characterSheet(s).stamina).toMatchObject({ max: 6, current: 6, conditioning: 2 })
    expect(characterSheet({ ...s, staminaSpent: 3 }).stamina).toMatchObject({ max: 6, current: 3 })
  })
  it('counts item capacity bonuses without confusing reduced costs with extra capacity', () => {
    const item = { ...BY_ID.shield, staminaBonus: 1 }
    expect(staminaFromComponents(BY_ID.varro, [BY_ID.shield], [], 0).max).toBe(4)
    expect(staminaFromComponents(BY_ID.varro, [item], [BY_ID['training-max-stamina']], 20)).toMatchObject({ equipment: 1, max: 7, current: 0 })
  })
  it('migrates older settings and rejects duplicate or unknown training entries', () => {
    expect(sanitizeSettings('hero', {}).training).toEqual([])
    const s = sanitizeSettings('hero', { training: ['training-max-stamina', 'training-max-stamina', 'missing'], staminaSpent: 99 })
    expect(s.training).toEqual(['training-max-stamina'])
    expect(characterSheet(s).stamina).toMatchObject({ max: 6, current: 0 })
  })
})
