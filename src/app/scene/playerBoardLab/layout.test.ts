import { describe, expect, it } from 'vitest'
import { createLayout, defaults, EQUIPMENT, layoutWarnings, PRESETS, sanitizeSettings, type LayoutId } from './layout'

describe('isolated player board lab layouts', () => {
  for (const id of Object.keys(PRESETS) as LayoutId[]) {
    it(`${id}: fits all populated zones and preserves the body-shaped equal-card layout`, () => {
      const settings = defaults(id), layout = createLayout(id, settings)
      expect(layoutWarnings(layout)).toEqual([])
      const cards = Object.fromEntries(layout.cards.map(card => [card.id, card]))
      for (const key of EQUIPMENT) {
        expect(cards[key].width).toBe(settings.cardWidth)
        expect(cards[key].depth).toBe(settings.cardWidth * settings.cardRatio)
        expect(cards[key].depth).toBeGreaterThan(cards[key].width)
      }
      expect(cards.helmet.x).toBe(cards.cuirass.x)
      expect(cards.greaves.x).toBe(cards.cuirass.x)
      expect(cards.helmet.z).toBeLessThan(cards.cuirass.z)
      expect(cards.greaves.z).toBeGreaterThan(cards.cuirass.z)
      expect(cards.shield.x).toBeLessThan(cards.cuirass.x)
      expect(cards.weapon.x).toBeGreaterThan(cards.cuirass.x)
      expect(cards.shield.z).toBe(cards.weapon.z)
    })
  }
  it('reports an overfull board instead of silently distorting the cards', () => {
    const settings = { ...defaults('imperial'), width: 9, depth: 7, cardWidth: 1.5, cardRatio: 1.8, spacing: 0.6 }
    expect(layoutWarnings(createLayout('imperial', settings)).length).toBeGreaterThan(0)
  })
  it('sanitizes persisted settings and does not accept invalid theme or nonfinite camera values', () => {
    expect(sanitizeSettings('imperial', { theme: 'pink', cardWidth: 100, distance: NaN, elevation: -10, populated: false }))
      .toMatchObject({ theme: 'red', cardWidth: 1.5, distance: 18, elevation: 25, populated: false })
    expect(sanitizeSettings('duelist', null)).toEqual(defaults('duelist'))
  })
})
