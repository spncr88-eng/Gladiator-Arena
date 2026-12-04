import { describe, expect, it } from 'vitest'
import { BY_ID, CATALOG, DICE, GLADIATORS } from './componentCatalog'
import { createLayout, defaults, sanitizeSettings } from './layout'

describe('December 4 component reference', () => {
  it('contains the entire supplied set, with unique IDs and bounded artwork crops', () => {
    expect(new Set(CATALOG.map(c=>c.id)).size).toBe(CATALOG.length)
    expect(CATALOG.reduce<Record<string,number>>((counts,c)=>({...counts,[c.category]:(counts[c.category]??0)+1}),{}))
      .toEqual({Gladiators:8,Weapons:8,Armor:4,Reactions:6,Tactics:4,Tokens:4,Dice:12,Resources:2,Rules:4})
    for (const c of CATALOG) if(c.rect) {
      const [x,y,w,h]=c.rect
      expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0)
      expect(w).toBeGreaterThan(0);expect(h).toBeGreaterThan(0)
      expect(x+w).toBeLessThanOrEqual(1448);expect(y+h).toBeLessThanOrEqual(1086)
    }
  })
  it('uses the written eight-face distributions, with a six-sided brawling die', () => {
    for(const die of DICE) expect(die.faces).toHaveLength(die.id==='brawling'?6:8)
    expect(BY_ID.wood.faces?.filter(f=>f==='Block')).toHaveLength(4)
    expect(BY_ID.black.faces?.filter(f=>f==='Hit')).toHaveLength(4)
    expect(BY_ID.red.faces?.filter(f=>f==='Double hit')).toHaveLength(3)
    expect(BY_ID.white.faces?.filter(f=>f==='Blank')).toHaveLength(4)
    expect(BY_ID.white.faces?.filter(f=>f==='Hit')).toHaveLength(4)
    expect(BY_ID.bronze.faces?.filter(f=>f==='Block')).toHaveLength(5)
    expect(BY_ID.iron.faces?.filter(f=>f==='Block')).toHaveLength(6)
    expect(BY_ID.steel.faces?.filter(f=>f==='Block')).toHaveLength(6)
    expect(BY_ID.steel.faces?.filter(f=>f==='Blank')).toHaveLength(1)
    expect(BY_ID.steel.faces?.filter(f=>f==='Double block')).toHaveLength(1)
    expect(BY_ID.concentration.faces?.filter(f=>f==='Focus +2')).toHaveLength(6)
  })
  it('keeps the approved physical layout identical for every roster and blue-die selection', () => {
    const original=createLayout('hero',defaults('hero'))
    for(const gladiator of GLADIATORS) for(const blueDie of ['endurance','concentration','adrenaline','brawling']) {
      const settings=sanitizeSettings('hero',{gladiator:gladiator.id,blueDie,reactionSet:'advanced'})
      expect(createLayout('hero',settings)).toEqual(original)
      expect(settings.gladiator).toBe(gladiator.id);expect(settings.blueDie).toBe(blueDie)
    }
    expect(sanitizeSettings('hero',{gladiator:'unknown',blueDie:'invalid'})).toMatchObject({gladiator:'murmillo',blueDie:'endurance'})
  })
})
