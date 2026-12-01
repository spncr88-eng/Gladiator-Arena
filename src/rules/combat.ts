import { FACE_LABELS, WEAPON_DEFS } from '../data'
import {
  playtestPool,
  rollDicePool,
  summarizeRolls,
  type RolledFace,
} from './diceRoll'
import type { Rng } from './rng'
import type { CombatResult, GladiatorState, PlaytestState } from './types'

/**
 * Mixed weapon / playtest pool → direct damage to health.
 * Crit / Precision / Poise are recorded; special effects deferred.
 */
export function resolveWeaponAttack(
  attacker: GladiatorState,
  defender: GladiatorState,
  playtest: PlaytestState,
  rng: Rng,
): CombatResult {
  const weapon = WEAPON_DEFS[attacker.weaponId]
  const weaponName = weapon?.name ?? attacker.weaponId
  // Prefer playtest mixed pool when any dice are configured
  const pool =
    playtest.redDiceCount + playtest.blueDiceCount > 0
      ? playtestPool(playtest)
      : (weapon?.dice ?? [])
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
    poise: summary.poise,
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
    `  Damage ${result.totalDamage} · Crit ${result.criticals} · Precision ${result.precision} · Poise ${result.poise}`,
    `  ${result.defenderName} HP ${result.defenderHealthBefore} → ${result.defenderHealthAfter}`,
  ]
  if (result.defeated) {
    lines.push(`  ${result.defenderName} is defeated!`)
  }
  return lines
}
