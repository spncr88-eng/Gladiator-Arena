import { FACE_LABELS, offensiveDiceTotal, WEAPON_DEFS, type DieColor } from '../data'
import {
  playtestPool,
  rollDicePool,
  summarizeRolls,
  type RolledFace,
} from './diceRoll'
import type { Rng } from './rng'
import type { CombatResult, GladiatorState, PlaytestState } from './types'

/**
 * Dice this attack will roll. Playtest offensive counts win when any are set;
 * otherwise the weapon's own pool is used.
 */
export function attackPool(
  attacker: GladiatorState,
  playtest: PlaytestState,
): { color: DieColor; count: number }[] {
  if (offensiveDiceTotal(playtest) > 0) return playtestPool(playtest)
  const weapon = WEAPON_DEFS[attacker.weaponId]
  return (weapon?.dice ?? []).map((entry) => ({
    color: entry.color,
    count: entry.count,
  }))
}

/**
 * Mixed weapon / playtest pool → direct damage to health.
 * Crit / Precision recorded; Special / Instinct / Kick / armor deferred.
 * Blue no longer contributes conventional weapon damage.
 */
export function resolveWeaponAttack(
  attacker: GladiatorState,
  defender: GladiatorState,
  playtest: PlaytestState,
  rng: Rng,
  poolOverride?: readonly import('../data').DicePoolEntry[],
): CombatResult {
  const rolls = rollDicePool(poolOverride ?? attackPool(attacker, playtest), playtest, rng)
  return resolveAttackRolls(attacker, defender, rolls)
}

export function resolveAttackRolls(attacker: GladiatorState, defender: GladiatorState, rolls: RolledFace[], armorRolls: RolledFace[] = []): CombatResult {
  const weapon = WEAPON_DEFS[attacker.weaponId]
  const weaponName = weapon?.name ?? attacker.weaponId
  const summary = summarizeRolls(rolls)
  const protection = summarizeRolls(armorRolls).totalProtection
  const guarded = defender.perfectGuard === true && attacker.team !== defender.team
  const incomingDamage = Math.max(0, summary.totalDamage - protection)
  const damage = guarded ? 0 : incomingDamage
  const healthAfter = Math.max(0, defender.health - damage)
  const defeated = healthAfter <= 0

  return {
    ...(guarded ? { perfectGuard: true, preventedDamage: incomingDamage } : {}),
    attackerId: attacker.id,
    defenderId: defender.id,
    attackerName: attacker.name,
    defenderName: defender.name,
    weaponName,
    rolls,
    totalDamage: damage, armorRolls, totalProtection: protection,
    criticals: summary.criticals,
    precision: summary.precision,
    poise: 0,
    defenderHealthBefore: defender.health,
    defenderHealthAfter: healthAfter,
    defeated,
  }
}

export function formatCombatResult(result: CombatResult): string[] {
  const faces = result.rolls
    .map((r) => `${r.color[0]!.toUpperCase()}:${FACE_LABELS[r.symbol]}`)
    .join(', ')
  const lines = [
    `${result.attackerName} ${result.abilityName ? `uses ${result.abilityName} against` : 'attacks'} ${result.defenderName} with ${result.weaponName}`,
    `  Dice: ${faces || '(none)'}`,
    ...(result.armorRolls?.length ? [`  Armor: ${result.armorRolls.map(r => FACE_LABELS[r.symbol]).join(', ')} · blocks ${result.totalProtection ?? 0}`] : []),
    `  Damage ${result.totalDamage} · Crit ${result.criticals} · Precision ${result.precision}`,
    ...(result.perfectGuard ? [`  Perfect Guard prevents ${result.preventedDamage ?? 0} damage and is consumed.`] : []),
    `  ${result.defenderName} HP ${result.defenderHealthBefore} → ${result.defenderHealthAfter}`,
  ]
  if (result.defeated) {
    lines.push(`  ${result.defenderName} is defeated!`)
  }
  return lines
}
