import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { BY_ID, CATALOG, COMPONENT_ROOT, DICE, GLADIATORS, SHEETS } from './componentCatalog'
import { createLayout, defaults, sanitizeSettings } from './layout'

describe('December 4 component reference', () => {
  it('contains the entire supplied set, with unique IDs and bounded artwork crops', () => {
    expect(new Set(CATALOG.map(c=>c.id)).size).toBe(CATALOG.length)
    expect(CATALOG.reduce<Record<string,number>>((counts,c)=>({...counts,[c.category]:(counts[c.category]??0)+1}),{}))
      .toEqual({Gladiators:8,Weapons:8,Armor:6,Reactions:6,Tactics:7,Tokens:4,Dice:17,Resources:2,Rules:4,Training:5,Conditioning:4,Gold:2})
    const sizes = Object.fromEntries(SHEETS.map(sheet => {
      const png = readFileSync(new URL(`../../../../public${COMPONENT_ROOT}${sheet}.png`, import.meta.url))
      return [sheet, [png.readUInt32BE(16), png.readUInt32BE(20)]]
    }))
    for (const c of CATALOG) if(c.imageUrl) {
      const png=readFileSync(new URL('../../../../public'+c.imageUrl,import.meta.url))
      expect(png.readUInt32BE(16)).toBeGreaterThan(0)
      expect(png.readUInt32BE(20)).toBeGreaterThan(0)
    }
    for (const c of CATALOG) if(c.rect) {
      const [x,y,w,h]=c.rect
      const [sheetWidth,sheetHeight]=sizes[c.sheet!]
      expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0)
      expect(w).toBeGreaterThan(0);expect(h).toBeGreaterThan(0)
      expect(x+w).toBeLessThanOrEqual(sheetWidth);expect(y+h).toBeLessThanOrEqual(sheetHeight)
    }
  }, 20_000)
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
    expect(sanitizeSettings('hero',{gladiator:'unknown',blueDie:'invalid'})).toMatchObject({gladiator:'varro',blueDie:'endurance'})
  })
})
