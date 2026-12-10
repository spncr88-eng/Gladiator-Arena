import { describe, expect, it } from 'vitest'
import { tableSheets, selectedTableSheets, tableResourceCounts } from './tableCharacterSheets'
import { initialResourceCubes } from './resourceCubeLayout'
import { characterSheet } from './playerBoardLab/characterSheet'
describe('main-table resources', () => {
  it('uses roster stamina instead of filling every well', () => {
    const counts = tableResourceCounts(tableSheets())
    expect(counts.A).toEqual({stamina:4,focus:0})
    expect(initialResourceCubes(counts)).toHaveLength(16)
  })
  it('keeps each players equipment, training, spent stamina and earned focus independent', () => {
    const sheets = tableSheets({ A: { training:['training-max-stamina','training-focus'], staminaSpent:2, focusAvailable:3, offhand:'shield' } })
    expect(characterSheet(sheets.A).stamina).toMatchObject({max:6,current:4,equipment:0})
    const counts=tableResourceCounts(sheets)
    expect(counts.A).toEqual({stamina:4,focus:3})
    expect(counts.B).toEqual({stamina:4,focus:0})
    expect(initialResourceCubes(counts).filter(c=>c.id.startsWith('A-focus'))).toHaveLength(3)
  })
  it('uses the selected miniature identity without discarding the loadout', () => {
    const sheets=selectedTableSheets(tableSheets({A:{training:['training-max-stamina']}}),{A:'talon',B:'brutus',C:'livia',D:'brutus',E:'talon',F:'titus',G:'decimus',H:'varro',I:'felix'})
    expect(characterSheet(sheets.A).character.title).toBe('Talon')
    expect(characterSheet(sheets.A).stamina.max).toBe(6)
  })
  it('sanitizes saved focus without treating the printed special cost as an inventory grant', () => {
    expect(tableSheets({A:{focusAvailable:99}}).A.focusAvailable).toBe(10)
    expect(tableSheets({A:{focusAvailable:-4}}).A.focusAvailable).toBe(0)
    expect(tableSheets({A:{gladiator:'varro'}}).A.focusAvailable).toBe(0)
  })
})
