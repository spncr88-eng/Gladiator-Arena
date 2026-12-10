import { describe, expect, it } from 'vitest'
import {
  BLACK_MARTIAL_DISTRIBUTION,
  GREEN_MASTERY_DISTRIBUTION,
} from '../data'
import {
  applyCommit,
  applyLock,
  applyReroll,
  applySpecialPlaceholder,
  applyWild,
  createAbilitySession,
} from './greenAbilities'
import { canCancelOrForceRerollAttackDie } from './armorResolve'
import { createMatchRng } from './state'
import type { RolledFace } from './diceRoll'

const settings = {
  redDistribution: 'E' as const,
  goldDistribution: 'doubleHeavy' as const,
  redDiceCount: 0,
  blueDiceCount: 0,
  blackDiceCount: 0,
  greenDiceCount: 0,
  woodDiceCount: 0,
  bronzeDiceCount: 0,
  silverDiceCount: 0,
  goldDiceCount: 0,
}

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

describe('black / green distributions', () => {
  it('Black Martial has 1 blank · 6 hit · 1 crit', () => {
    expect(BLACK_MARTIAL_DISTRIBUTION).toHaveLength(8)
    const count = (s: string) =>
      BLACK_MARTIAL_DISTRIBUTION.filter((f) => f.symbol === s).length
    expect(count('blank')).toBe(1)
    expect(count('hit')).toBe(6)
    expect(count('critical')).toBe(1)
    expect(count('doubleHit')).toBe(0)
    const avg =
      BLACK_MARTIAL_DISTRIBUTION.reduce((a, f) => a + f.damage, 0) / 8
    expect(avg).toBe(0.875)
  })

  it('Green Mastery has utility faces only', () => {
    expect(GREEN_MASTERY_DISTRIBUTION).toHaveLength(8)
    const count = (s: string) =>
      GREEN_MASTERY_DISTRIBUTION.filter((f) => f.symbol === s).length
    expect(count('reroll')).toBe(2)
    expect(count('lock')).toBe(2)
    expect(count('commit')).toBe(2)
    expect(count('special')).toBe(1)
    expect(count('wild')).toBe(1)
    expect(GREEN_MASTERY_DISTRIBUTION.every((f) => f.damage === 0)).toBe(true)
  })
})

describe('green abilities', () => {
  it('rerolls another die once and consumes the ability', () => {
    const rng = createMatchRng(3)
    let session = createAbilitySession(
      [
        face({ color: 'green', symbol: 'reroll', faceIndex: 0 }),
        face({ color: 'black', symbol: 'hit', damage: 1, faceIndex: 1 }),
      ],
      3,
    )
    const ok = applyReroll(session, 0, 1, settings, rng)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    session = ok.session
    expect(session.consumedAbilityIndices).toContain(0)
    expect(session.voluntaryRerollCounts[1]).toBe(1)
    const again = applyReroll(session, 0, 1, settings, rng)
    expect(again.ok).toBe(false)
  })

  it('locks another die against cancel and forced reroll', () => {
    const session = createAbilitySession(
      [
        face({ color: 'green', symbol: 'lock', faceIndex: 2 }),
        face({ color: 'red', symbol: 'doubleHit', damage: 2, faceIndex: 4 }),
      ],
      3,
    )
    const ok = applyLock(session, 0, 1)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.session.lockedIndices).toEqual([1])
    expect(
      canCancelOrForceRerollAttackDie(ok.session.lockedIndices, 1, 'block'),
    ).toBe(false)
    expect(
      canCancelOrForceRerollAttackDie(ok.session.lockedIndices, 1, 'parry'),
    ).toBe(false)
    expect(
      canCancelOrForceRerollAttackDie(ok.session.lockedIndices, 1, 'forcedReroll'),
    ).toBe(false)
    expect(
      canCancelOrForceRerollAttackDie(ok.session.lockedIndices, 0, 'block'),
    ).toBe(true)
  })

  it('commit spends stamina and adds one die; second commit blocked', () => {
    const rng = createMatchRng(9)
    let session = createAbilitySession(
      [face({ color: 'green', symbol: 'commit', faceIndex: 4 })],
      3,
    )
    const ok = applyCommit(session, 0, 'black', settings, rng)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    session = ok.session
    expect(session.rolls).toHaveLength(2)
    expect(session.stamina).toBe(2)
    expect(session.commitCount).toBe(1)
    session = {
      ...session,
      rolls: [
        ...session.rolls,
        face({ color: 'green', symbol: 'commit', faceIndex: 5 }),
      ],
      voluntaryRerollCounts: [...session.voluntaryRerollCounts, 0],
    }
    const blocked = applyCommit(session, 2, 'red', settings, rng)
    expect(blocked.ok).toBe(false)
  })

  it('wild converts to a green face but not wild', () => {
    const session = createAbilitySession(
      [face({ color: 'green', symbol: 'wild', faceIndex: 7 })],
      3,
    )
    const bad = applyWild(session, 0, 'wild')
    expect(bad.ok).toBe(false)
    const ok = applyWild(session, 0, 'lock')
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.session.rolls[0]!.symbol).toBe('lock')
  })

  it('special is a placeholder notice', () => {
    const session = createAbilitySession(
      [face({ color: 'green', symbol: 'special', faceIndex: 6 })],
      3,
    )
    const ok = applySpecialPlaceholder(session, 0)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.notice.toLowerCase()).toContain('placeholder')
  })
})
