import { describe, expect, it } from 'vitest'
import { defaults } from './layout'
import { boardCardIds } from './HeroBoard'
import { SHEETS } from './componentCatalog'

describe('boardCardIds', () => {
  it('is a small subset of the full sheet catalog', () => {
    const ids = boardCardIds(defaults('hero'))
    expect(ids.length).toBeLessThan(SHEETS.length)
    expect(ids).toContain('varro')
    expect(ids).toContain('gladius')
    expect(ids).toContain('helmet')
  })
})
