import { describe, expect, it } from 'vitest'
import { GLADIATOR_MODELS, gladiatorModelUrl, usesLegacyGrounding } from './gladiatorModels'

describe('miniature identity', () => {
  it('resolves every roster identity independently of team', () => {
    for (const [name, url] of Object.entries(GLADIATOR_MODELS)) {
      for (const team of ['A', 'B'] as const) {
        expect(gladiatorModelUrl({ name: ` ${name.toUpperCase()} `, team })).toBe(url)
      }
    }
  })
  it('preserves the original Varro and unknown playtest fallbacks', () => {
    expect(GLADIATOR_MODELS.varro).toBe('/models/gladiators/sword-shield/hero.glb')
    expect(gladiatorModelUrl({ name: 'Marcus', team: 'A' })).toContain('/axe/')
    expect(gladiatorModelUrl({ name: 'Unknown', team: 'B' })).toBe(GLADIATOR_MODELS.varro)
  })
  it('restricts review overrides to known assets and the requested team', () => {
    expect(gladiatorModelUrl({ name: 'Cassius', team: 'B' }, '?miniatureA=felix')).toBe(GLADIATOR_MODELS.cassius)
    expect(gladiatorModelUrl({ name: 'Cassius', team: 'B' }, '?miniatureB=varro')).toBe(GLADIATOR_MODELS.varro)
    expect(gladiatorModelUrl({ name: 'Cassius', team: 'B' }, '?miniatureB=../../bad')).toBe(GLADIATOR_MODELS.cassius)
  })
  it('keeps legacy grounding only for the original two sculpts', () => {
    expect(usesLegacyGrounding(GLADIATOR_MODELS.varro)).toBe(true)
    expect(usesLegacyGrounding('/models/gladiators/axe/hero.glb')).toBe(true)
    for (const [name, url] of Object.entries(GLADIATOR_MODELS)) {
      if (name !== 'varro') expect(usesLegacyGrounding(url)).toBe(false)
    }
  })
})
