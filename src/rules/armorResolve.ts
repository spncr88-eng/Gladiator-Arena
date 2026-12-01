import type { RolledFace } from './diceRoll'

/**
 * Armor absorbs damage; it does not cancel attack dice.
 * Locked attack results still produce damage that armor may absorb.
 * Excess protection is wasted.
 */

export type ArmorAbsorbResult = {
  incomingDamage: number
  totalProtection: number
  absorbed: number
  remainingDamage: number
  wastedProtection: number
}

export function totalArmorProtection(rolls: readonly RolledFace[]): number {
  return rolls.reduce((sum, r) => sum + r.protection, 0)
}

/** Apply armor absorption to incoming raw damage. */
export function absorbDamage(
  incomingDamage: number,
  armorRolls: readonly RolledFace[],
): ArmorAbsorbResult {
  const totalProtection = totalArmorProtection(armorRolls)
  const absorbed = Math.min(Math.max(0, incomingDamage), totalProtection)
  return {
    incomingDamage: Math.max(0, incomingDamage),
    totalProtection,
    absorbed,
    remainingDamage: Math.max(0, incomingDamage) - absorbed,
    wastedProtection: Math.max(0, totalProtection - absorbed),
  }
}

/**
 * Placeholder active defensive reactions that Lock blocks canceling.
 * Real Block / Heavy Block / Parry systems are not finalized.
 */
export type ActiveDefenseKind = 'block' | 'heavyBlock' | 'parry' | 'forcedReroll'

/**
 * Whether an attack die result can be canceled / forcibly rerolled.
 * Lock protects the result itself; armor may still absorb its damage.
 */
export function canCancelOrForceRerollAttackDie(
  lockedIndices: readonly number[],
  dieIndex: number,
  _reaction: ActiveDefenseKind,
): boolean {
  return !lockedIndices.includes(dieIndex)
}
