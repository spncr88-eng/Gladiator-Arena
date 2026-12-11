import { describe, expect, it } from 'vitest'
import { BY_ID, CATALOG, DICE } from './componentCatalog'
import { LIBRARY_CATALOG, WOOD_DEFENSE_CANDIDATE } from './libraryReviewCandidates'

describe('unapproved wooden Defense die review boundary', () => {
  it('keeps the candidate outside the approved/gameplay catalog and preserves its order', () => {
    expect(CATALOG.some(item => item.id === WOOD_DEFENSE_CANDIDATE.id)).toBe(false)
    expect(DICE.some(item => item.id === WOOD_DEFENSE_CANDIDATE.id)).toBe(false)
    expect(BY_ID[WOOD_DEFENSE_CANDIDATE.id]).toBeUndefined()
    expect(LIBRARY_CATALOG.filter(item => item.id !== WOOD_DEFENSE_CANDIDATE.id)).toEqual(CATALOG)
    const woodIndex = LIBRARY_CATALOG.findIndex(item => item.id === 'wood')
    expect(LIBRARY_CATALOG[woodIndex]).toBe(BY_ID.wood)
    expect(LIBRARY_CATALOG[woodIndex + 1]).toBe(WOOD_DEFENSE_CANDIDATE)
    expect(LIBRARY_CATALOG.find(item => item.category === 'Dice')).toBe(CATALOG.find(item => item.category === 'Dice'))
  })
  it('preserves the approved eight-face distribution without mutating its face table', () => {
    expect(WOOD_DEFENSE_CANDIDATE.faces).toEqual(BY_ID.wood.faces)
    expect(WOOD_DEFENSE_CANDIDATE.faces).not.toBe(BY_ID.wood.faces)
    expect(WOOD_DEFENSE_CANDIDATE.faces.filter(face => face === 'Block')).toHaveLength(4)
    expect(WOOD_DEFENSE_CANDIDATE.faces.filter(face => face === 'Blank')).toHaveLength(4)
    expect(WOOD_DEFENSE_CANDIDATE.status).toBe('unapproved')
    expect(WOOD_DEFENSE_CANDIDATE.modelUrl).toMatch(/^\/experiments\//)
  })
})
