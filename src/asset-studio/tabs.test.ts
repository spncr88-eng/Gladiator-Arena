import { describe, expect, it } from 'vitest'
import { DEFAULT_STUDIO_TAB, parseStudioTab, STUDIO_TABS } from './tabs'
import { DEFAULT_COLLECTION_ID, findCollection, STUDIO_COLLECTIONS } from './collections'

describe('asset studio shell contracts', () => {
  it('exposes Miniatures and UI tabs', () => {
    expect(STUDIO_TABS.map((t) => t.id)).toEqual(['miniatures', 'ui'])
    expect(DEFAULT_STUDIO_TAB).toBe('miniatures')
  })

  it('parses tab query values with a safe default', () => {
    expect(parseStudioTab('ui')).toBe('ui')
    expect(parseStudioTab('miniatures')).toBe('miniatures')
    expect(parseStudioTab('nope')).toBe('miniatures')
    expect(parseStudioTab(null)).toBe('miniatures')
  })

  it('registers Gladiator Arena as a collection, not the shell identity', () => {
    expect(STUDIO_COLLECTIONS[0]?.id).toBe('gladiator-arena')
    expect(DEFAULT_COLLECTION_ID).toBe('gladiator-arena')
    expect(findCollection('missing').themeClass).toBe('theme-gladiator-arena')
  })
})
