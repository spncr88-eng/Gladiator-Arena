import { describe, expect, it } from 'vitest'
import { HERO } from './heroLayout'
import {
  CONCEPT_C_REACTION,
  CONCEPT_C_WELL,
  conceptCSocketPitch,
  conceptCWarnings,
  createConceptCLayout,
} from './conceptCLayout'

describe('Concept C assembled board layout', () => {
  const layout = createConceptCLayout()

  it('keeps real card footprints and seats every piece on one tablet', () => {
    expect(conceptCWarnings(layout), conceptCWarnings(layout).join('; ')).toEqual([])
    for (const card of layout.cards.filter(c => c.kind === 'equipment')) {
      expect(card.width / HERO.unitsPerMm).toBeCloseTo(HERO.equipmentMm.width)
      expect(card.depth / HERO.unitsPerMm).toBeCloseTo(HERO.equipmentMm.height)
    }
    const glad = layout.cards.find(c => c.kind === 'gladiator')!
    expect(glad.width / HERO.unitsPerMm).toBeCloseTo(63)
    expect(glad.depth / HERO.unitsPerMm).toBeCloseTo(88)
    for (const card of layout.reactions) {
      expect(card.width).toBeCloseTo(CONCEPT_C_REACTION.width)
      expect(card.depth).toBeCloseTo(CONCEPT_C_REACTION.depth)
    }
  })

  it('builds five framed dice banks with eight comfortably spaced sockets', () => {
    expect(layout.banks).toHaveLength(5)
    expect(layout.tracks).toHaveLength(5)
    for (const bank of layout.banks) {
      expect(bank.track.wells).toHaveLength(8)
      expect(bank.frame.width).toBeGreaterThan(bank.labelPad.width)
      expect(bank.frame.depth).toBeGreaterThan(CONCEPT_C_WELL.openingDepth)
    }
    expect(layout.reactions).toHaveLength(4)
    expect(conceptCSocketPitch).toBeGreaterThan(CONCEPT_C_WELL.openingWidth + 0.18)
    expect(layout.tracks.find(t => t.id === 'gladiator')?.label).toBe('GLADIATOR DICE')
  })

  it('separates identity, equipment, dice, and reaction structure with panel frames', () => {
    expect(layout.identityFrame.width).toBeGreaterThan(layout.panel.width)
    expect(layout.equipmentFrame.width).toBeGreaterThan(HERO.equipmentMm.width * HERO.unitsPerMm)
    expect(layout.diceColumnFrame.depth).toBeGreaterThan(layout.reactionBay.depth)
    expect(layout.compartments).toHaveLength(6)
    expect(layout.panel.depth).toBeGreaterThan(2)
  })
})
