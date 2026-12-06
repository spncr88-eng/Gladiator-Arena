import { describe, expect, it } from 'vitest'
import { defaults } from './layout'
import { prioritySheetNames } from './HeroBoard'
import { SHEETS } from './componentCatalog'

describe('prioritySheetNames', () => {
  it('loads far fewer sheets than the full catalog for a starting board', () => {
    const names = prioritySheetNames(defaults('hero'))
    expect(names.length).toBeLessThan(SHEETS.length / 2)
    expect(names).toContain('weapon-gladius-matched')
    expect(names).toContain('gladiator-varro-rounded')
    expect(names).toContain('reaction-dodge-1-portrait')
  })
})
