import { describe, expect, it } from 'vitest'
import {
  BLUE_FINESSE_DISTRIBUTION,
  BRONZE_ARMOR_DISTRIBUTION,
  GOLD_ARMOR_DOUBLE_HEAVY,
  GOLD_ARMOR_SINGLE_HEAVY,
  SILVER_ARMOR_DISTRIBUTION,
} from '../data'
import {
  applyInstinctPlaceholder,
  applyKick,
  applyPrecision,
  applyRecover,
  applySand,
  createBlueAbilitySession,
  filterArmorPoolAfterSand,
  resolveKickPlan,
} from './blueAbilities'
import { absorbDamage } from './armorResolve'
import type { RolledFace } from './diceRoll'

function face(
  partial: Partial<RolledFace> & Pick<RolledFace, 'color' | 'symbol'>,
): RolledFace {
  return {
    damage: 0,
    protection: 0,
    grantsPrecision: false,
    isCritical: false,
    faceIndex: 0,
    ...partial,
  }
}

describe('blue finesse distribution', () => {
  it('has skill faces and zero weapon damage', () => {
    expect(BLUE_FINESSE_DISTRIBUTION).toHaveLength(8)
    const count = (s: string) =>
      BLUE_FINESSE_DISTRIBUTION.filter((f) => f.symbol === s).length
    expect(count('recover')).toBe(2)
    expect(count('precision')).toBe(2)
    expect(count('kick')).toBe(2)
    expect(count('sand')).toBe(1)
    expect(count('instinct')).toBe(1)
    expect(count('hit')).toBe(0)
    expect(count('blank')).toBe(0)
    expect(BLUE_FINESSE_DISTRIBUTION.every((f) => f.damage === 0)).toBe(true)
  })
})

describe('armor distributions', () => {
  it('bronze / silver / gold averages match design', () => {
    const avg = (faces: readonly { protection?: number }[]) =>
      faces.reduce((s, f) => s + (f.protection ?? 0), 0) / faces.length

    expect(BRONZE_ARMOR_DISTRIBUTION).toHaveLength(8)
    expect(avg(BRONZE_ARMOR_DISTRIBUTION)).toBe(0.5)
    expect(avg(SILVER_ARMOR_DISTRIBUTION)).toBe(0.625)
    expect(avg(GOLD_ARMOR_DOUBLE_HEAVY)).toBe(0.875)
    expect(avg(GOLD_ARMOR_SINGLE_HEAVY)).toBe(0.75)

    expect(
      GOLD_ARMOR_DOUBLE_HEAVY.filter((f) => f.symbol === 'doubleShield'),
    ).toHaveLength(2)
    expect(
      GOLD_ARMOR_SINGLE_HEAVY.filter((f) => f.symbol === 'doubleShield'),
    ).toHaveLength(1)
  })

  it('armor absorbs damage without canceling attack dice', () => {
    const armor = [
      face({ color: 'bronze', symbol: 'shield', protection: 1 }),
      face({ color: 'gold', symbol: 'doubleShield', protection: 2 }),
      face({ color: 'bronze', symbol: 'blank' }),
    ]
    const result = absorbDamage(4, armor)
    expect(result.totalProtection).toBe(3)
    expect(result.absorbed).toBe(3)
    expect(result.remainingDamage).toBe(1)
    expect(result.wastedProtection).toBe(0)

    const waste = absorbDamage(1, armor)
    expect(waste.absorbed).toBe(1)
    expect(waste.wastedProtection).toBe(2)
  })
})

describe('blue abilities', () => {
  it('recover restores stamina up to max', () => {
    let session = createBlueAbilitySession(
      [face({ color: 'blue', symbol: 'recover' })],
      1,
      3,
    )
    const ok = applyRecover(session, 0)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.session.stamina).toBe(2)
    session = ok.session
    const again = applyRecover(session, 0)
    expect(again.ok).toBe(false)
  })

  it('precision disables a defensive ability', () => {
    const session = createBlueAbilitySession(
      [face({ color: 'blue', symbol: 'precision', grantsPrecision: true })],
      3,
      3,
    )
    const ok = applyPrecision(session, 0, 'block')
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.session.disabledDefensiveAbilities).toEqual(['block'])
  })

  it('kicks combine with a configurable hex cap and flat stamina loss', () => {
    expect(resolveKickPlan(1).pushHexes).toBe(1)
    expect(resolveKickPlan(2).pushHexes).toBe(2)
    expect(resolveKickPlan(3).pushHexes).toBe(2)
    expect(resolveKickPlan(3).staminaLoss).toBe(1)

    let session = createBlueAbilitySession(
      [
        face({ color: 'blue', symbol: 'kick' }),
        face({ color: 'blue', symbol: 'kick' }),
      ],
      3,
      3,
    )
    let ok = applyKick(session, 0)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    session = ok.session
    ok = applyKick(session, 1)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.session.pendingKick?.pushHexes).toBe(2)
    expect(ok.session.pendingKick?.staminaLoss).toBe(1)
  })

  it('sand removes an armor die index from the pool', () => {
    const session = createBlueAbilitySession(
      [face({ color: 'blue', symbol: 'sand' })],
      3,
      3,
    )
    const ok = applySand(session, 0, 1, 3)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.session.sandRemovedArmorIndices).toEqual([1])
    expect(filterArmorPoolAfterSand(['a', 'b', 'c'], [1])).toEqual(['a', 'c'])
  })

  it('instinct is a placeholder', () => {
    const session = createBlueAbilitySession(
      [face({ color: 'blue', symbol: 'instinct' })],
      3,
      3,
    )
    const ok = applyInstinctPlaceholder(session, 0)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.notice.toLowerCase()).toContain('placeholder')
  })
})
