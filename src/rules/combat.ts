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
): CombatResult {
  const weapon = WEAPON_DEFS[attacker.weaponId]
  const weaponName = weapon?.name ?? attacker.weaponId
  const pool = attackPool(attacker, playtest)
  const rolls: RolledFace[] = rollDicePool(pool, playtest, rng)
  const summary = summarizeRolls(rolls)
  const healthAfter = Math.max(0, defender.health - summary.totalDamage)
  const defeated = healthAfter <= 0

  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    attackerName: attacker.name,
    defenderName: defender.name,
    weaponName,
    rolls,
    totalDamage: summary.totalDamage,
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
    `${result.attackerName} attacks ${result.defenderName} with ${result.weaponName}`,
    `  Dice: ${faces || '(none)'}`,
    `  Damage ${result.totalDamage} · Crit ${result.criticals} · Precision ${result.precision}`,
    `  ${result.defenderName} HP ${result.defenderHealthBefore} → ${result.defenderHealthAfter}`,
  ]
  if (result.defeated) {
    lines.push(`  ${result.defenderName} is defeated!`)
  }
  return lines
}
