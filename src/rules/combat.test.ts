import { describe, expect, it } from 'vitest'
import {
  BLUE_FINESSE_DISTRIBUTION,
  RED_DISTRIBUTION_C,
  RED_DISTRIBUTION_D,
  RED_DISTRIBUTION_E,
} from '../data'
import { attackPool, resolveWeaponAttack } from './combat'
import {
  playtestPool,
  rollCustomDie,
  rollDicePool,
  summarizeRolls,
  totalDamage,
} from './diceRoll'
import { applyIntent } from './intents'
import { createMatchRng, createInitialState } from './state'
import { hexDistance } from './hex'

const emptyArmor = {
  woodDiceCount: 0,
  bronzeDiceCount: 0,
  silverDiceCount: 0,
  goldDiceCount: 0,
  goldDistribution: 'doubleHeavy' as const,
}

describe('red distributions', () => {
  it('Option C, D, and E each have 8 faces with expected counts', () => {
    expect(RED_DISTRIBUTION_C).toHaveLength(8)
    expect(RED_DISTRIBUTION_D).toHaveLength(8)
    expect(RED_DISTRIBUTION_E).toHaveLength(8)

    const count = (faces: typeof RED_DISTRIBUTION_C, symbol: string) =>
      faces.filter((f) => f.symbol === symbol).length

    expect(count(RED_DISTRIBUTION_C, 'blank')).toBe(3)
    expect(count(RED_DISTRIBUTION_C, 'hit')).toBe(2)
    expect(count(RED_DISTRIBUTION_C, 'doubleHit')).toBe(2)
    expect(count(RED_DISTRIBUTION_C, 'critical')).toBe(1)

    expect(count(RED_DISTRIBUTION_D, 'blank')).toBe(2)
    expect(count(RED_DISTRIBUTION_D, 'hit')).toBe(3)
    expect(count(RED_DISTRIBUTION_D, 'doubleHit')).toBe(2)
    expect(count(RED_DISTRIBUTION_D, 'critical')).toBe(1)

    expect(count(RED_DISTRIBUTION_E, 'blank')).toBe(3)
    expect(count(RED_DISTRIBUTION_E, 'hit')).toBe(1)
    expect(count(RED_DISTRIBUTION_E, 'doubleHit')).toBe(3)
    expect(count(RED_DISTRIBUTION_E, 'critical')).toBe(1)

    const avgE =
      RED_DISTRIBUTION_E.reduce((s, f) => s + f.damage, 0) /
      RED_DISTRIBUTION_E.length
    expect(avgE).toBe(1)
  })

  it('critical is distinct and deals 1 damage', () => {
    const crit = RED_DISTRIBUTION_C.find((f) => f.symbol === 'critical')!
    expect(crit.damage).toBe(1)
    const hit = RED_DISTRIBUTION_C.find((f) => f.symbol === 'hit')!
    expect(crit.symbol).not.toBe(hit.symbol)
  })
})

describe('blue finesse distribution', () => {
  it('is personal skill with no weapon damage faces', () => {
    expect(BLUE_FINESSE_DISTRIBUTION).toHaveLength(8)
    const count = (symbol: string) =>
      BLUE_FINESSE_DISTRIBUTION.filter((f) => f.symbol === symbol).length
    expect(count('recover')).toBe(2)
    expect(count('precision')).toBe(2)
    expect(count('kick')).toBe(2)
    expect(count('sand')).toBe(1)
    expect(count('instinct')).toBe(1)
    expect(count('hit')).toBe(0)
    expect(count('critical')).toBe(0)
    expect(count('blank')).toBe(0)

    const avg =
      BLUE_FINESSE_DISTRIBUTION.reduce((s, f) => s + f.damage, 0) /
      BLUE_FINESSE_DISTRIBUTION.length
    expect(avg).toBe(0)

    const precision = BLUE_FINESSE_DISTRIBUTION.find(
      (f) => f.symbol === 'precision',
    )!
    expect(precision.grantsPrecision).toBe(true)
    expect(precision.damage).toBe(0)
  })
})

describe('rollCustomDie', () => {
  it('only returns faces from the selected table', () => {
    const rng = createMatchRng(5)
    const settings = {
      redDistribution: 'C' as const,
      redDiceCount: 3,
      blueDiceCount: 0,
      blackDiceCount: 0,
      greenDiceCount: 0,
      ...emptyArmor,
    }
    const allowed = new Set(RED_DISTRIBUTION_C.map((f) => f.symbol))
    for (let i = 0; i < 40; i++) {
      const roll = rollCustomDie('red', settings, rng)
      expect(allowed.has(roll.symbol)).toBe(true)
      expect(roll.color).toBe('red')
      expect(roll.faceIndex).toBeGreaterThanOrEqual(0)
      expect(roll.faceIndex).toBeLessThan(8)
    }
  })
})

describe('weapon attack', () => {
  it('applies total damage to health and can defeat', () => {
    const rng = createMatchRng(11)
    let state = createInitialState()
    state = {
      ...state,
      phase: 'activation',
      actingFirst: 'A',
      actingTeam: 'A',
      activeGladiatorId: 'gla-a1',
      hasAttacked: false,
      playtest: {
        redDistribution: 'C',
        redDiceCount: 5,
        blueDiceCount: 0,
        blackDiceCount: 0,
        greenDiceCount: 0,
        ...emptyArmor,
      },
      gladiators: state.gladiators.map((g) => {
        if (g.id === 'gla-a1') return { ...g, position: { q: 0, r: 0 } }
        return { ...g, position: { q: 1, r: 0 }, health: 2 }
      }),
    }

    expect(
      hexDistance(
        state.gladiators.find((g) => g.id === 'gla-a1')!.position,
        state.gladiators.find((g) => g.id === 'gla-b1')!.position,
      ),
    ).toBe(1)

    const attacker = state.gladiators.find((g) => g.id === 'gla-a1')!
    const defender = state.gladiators.find((g) => g.id === 'gla-b1')!
    const result = resolveWeaponAttack(
      attacker,
      defender,
      state.playtest,
      rng,
    )
    expect(result.rolls).toHaveLength(5)
    expect(result.totalDamage).toBe(totalDamage(result.rolls))
    expect(result.defenderHealthAfter).toBe(
      Math.max(0, 2 - result.totalDamage),
    )

    const viaIntent = applyIntent(
      state,
      { type: 'attack', attackerId: 'gla-a1', defenderId: 'gla-b1' },
      createMatchRng(11),
    )
    expect(viaIntent.ok).toBe(true)
    if (!viaIntent.ok) return
    expect(viaIntent.state.diceEvent?.kind).toBe('combat')
    if (viaIntent.state.diceEvent?.kind === 'combat') {
      expect(viaIntent.state.diceEvent.criticals).toBe(
        viaIntent.state.lastCombat!.criticals,
      )
      expect(viaIntent.state.diceEvent.precision).toBe(
        viaIntent.state.lastCombat!.precision,
      )
    }
    expect(viaIntent.state.hasAttacked).toBe(true)
    const def = viaIntent.state.gladiators.find((g) => g.id === 'gla-b1')!
    expect(def.health).toBe(viaIntent.state.lastCombat!.defenderHealthAfter)
    expect(def.blue).toBe(defender.blue)
    expect(def.red).toBe(defender.red)
  })

  it('rolls mixed red and blue pools together without blue damage', () => {
    const rng = createMatchRng(21)
    const state = createInitialState()
    const attacker = state.gladiators[0]!
    const defender = { ...state.gladiators[1]!, health: 6 }
    const playtest = {
      redDistribution: 'E' as const,
      redDiceCount: 2,
      blueDiceCount: 2,
      blackDiceCount: 0,
      greenDiceCount: 0,
      ...emptyArmor,
    }
    const result = resolveWeaponAttack(attacker, defender, playtest, rng)
    expect(result.rolls).toHaveLength(4)
    expect(result.rolls.filter((r) => r.color === 'red')).toHaveLength(2)
    expect(result.rolls.filter((r) => r.color === 'blue')).toHaveLength(2)
    const summary = summarizeRolls(result.rolls)
    expect(result.totalDamage).toBe(summary.totalDamage)
    expect(result.rolls.filter((r) => r.color === 'blue').every((r) => r.damage === 0)).toBe(
      true,
    )
    expect(result.criticals).toBe(summary.criticals)
    expect(result.precision).toBe(summary.precision)
  })

  it('rejects non-adjacent targets', () => {
    const rng = createMatchRng(2)
    const state = {
      ...createInitialState(),
      phase: 'activation' as const,
      actingFirst: 'A' as const,
      actingTeam: 'A' as const,
      activeGladiatorId: 'gla-a1',
      hasAttacked: false,
      gladiators: createInitialState().gladiators.map((g) => {
        if (g.id === 'gla-a1') return { ...g, position: { q: 0, r: 0 } }
        return { ...g, position: { q: 3, r: 0 } }
      }),
    }
    expect(
      applyIntent(
        state,
        { type: 'attack', attackerId: 'gla-a1', defenderId: 'gla-b1' },
        rng,
      ).ok,
    ).toBe(false)
  })
})

describe('playtest settings', () => {
  it('defaults to Option E and clamps dice counts', () => {
    const rng = createMatchRng(1)
    let state = createInitialState()
    expect(state.playtest.redDistribution).toBe('E')
    expect(state.playtest.goldDistribution).toBe('doubleHeavy')
    expect(state.playtest.redDiceCount).toBe(3)
    expect(state.playtest.blueDiceCount).toBe(0)
    expect(state.playtest.blackDiceCount).toBe(0)
    expect(state.playtest.greenDiceCount).toBe(0)
    expect(state.playtest.bronzeDiceCount).toBe(0)

    const d = applyIntent(
      state,
      { type: 'setRedDistribution', distribution: 'D' },
      rng,
    )
    expect(d.ok).toBe(true)
    if (!d.ok) return
    state = d.state
    expect(state.playtest.redDistribution).toBe('D')

    const count = applyIntent(
      state,
      { type: 'setRedDiceCount', count: 99 },
      rng,
    )
    expect(count.ok).toBe(true)
    if (!count.ok) return
    expect(count.state.playtest.redDiceCount).toBe(8)

    const blue = applyIntent(
      count.state,
      { type: 'setBlueDiceCount', count: 2 },
      rng,
    )
    expect(blue.ok).toBe(true)
    if (!blue.ok) return
    expect(blue.state.playtest.blueDiceCount).toBe(2)

    const black = applyIntent(
      blue.state,
      { type: 'setBlackDiceCount', count: 1 },
      rng,
    )
    expect(black.ok).toBe(true)
    if (!black.ok) return

    const green = applyIntent(
      black.state,
      { type: 'setGreenDiceCount', count: 1 },
      rng,
    )
    expect(green.ok).toBe(true)
    if (!green.ok) return

    const bronze = applyIntent(
      green.state,
      { type: 'setBronzeDiceCount', count: 2 },
      rng,
    )
    expect(bronze.ok).toBe(true)
    if (!bronze.ok) return

    const goldTable = applyIntent(
      bronze.state,
      { type: 'setGoldDistribution', distribution: 'singleHeavy' },
      rng,
    )
    expect(goldTable.ok).toBe(true)
    if (!goldTable.ok) return
    expect(goldTable.state.playtest.goldDistribution).toBe('singleHeavy')

    const pool = rollDicePool(
      playtestPool(goldTable.state.playtest),
      goldTable.state.playtest,
      rng,
    )
    // red clamped to 8 + blue 2 + black 1 + green 1
    expect(pool.length).toBe(8 + 2 + 1 + 1)
  })
})

describe('attackPool', () => {
  it('follows the playtest offensive counts, then the weapon', () => {
    const attacker = createInitialState(2, ['A', 'B']).gladiators[0]!
    const playtest = {
      ...createInitialState().playtest,
      redDiceCount: 3,
      blackDiceCount: 2,
      blueDiceCount: 0,
      greenDiceCount: 0,
    }
    expect(attackPool(attacker, playtest)).toEqual([
      { color: 'red', count: 3 },
      { color: 'black', count: 2 },
    ])
    expect(attackPool(attacker, {
      ...playtest,
      redDiceCount: 0,
      blackDiceCount: 0,
    })).toEqual([{ color: 'red', count: 3 }])
  })
})
