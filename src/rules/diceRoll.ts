import {
  facesForColor,
  type DieColor,
  type DicePoolEntry,
  type PlaytestSettings,
  WEAPON_DEFS,
} from '../data'
import type { Rng } from './rng'

export type RolledFace = {
  color: DieColor
  symbol: import('../data').FaceSymbol
  damage: number
  grantsPrecision: boolean
  grantsPoise: boolean
  isCritical: boolean
  /** Index into the color's 8-face table (for matching 3D orientation). */
  faceIndex: number
}

export type RollSummary = {
  totalDamage: number
  criticals: number
  precision: number
  poise: number
  blanks: number
  hits: number
  doubleHits: number
  rerolls: number
  locks: number
  commits: number
  specials: number
  wilds: number
}

export function rollCustomDie(
  color: DieColor,
  settings: PlaytestSettings,
  rng: Rng,
): RolledFace {
  const faces = facesForColor(color, settings.redDistribution)
  if (faces.length !== 8) {
    throw new Error(`Expected 8 faces, got ${faces.length}`)
  }
  const faceIndex = rng.int(0, faces.length - 1)
  const face = faces[faceIndex]!
  return {
    color,
    symbol: face.symbol,
    damage: face.damage,
    grantsPrecision: !!face.grantsPrecision,
    grantsPoise: !!face.grantsPoise,
    isCritical: !!face.isCritical,
    faceIndex,
  }
}

/**
 * Resolve a mixed pool. Playtest counts drive the dice box + combat when set.
 */
export function rollDicePool(
  pool: readonly DicePoolEntry[],
  settings: PlaytestSettings,
  rng: Rng,
): RolledFace[] {
  const results: RolledFace[] = []
  for (const entry of pool) {
    for (let i = 0; i < entry.count; i++) {
      results.push(rollCustomDie(entry.color, settings, rng))
    }
  }
  return results
}

/** Build the roll pool from playtest color counts (dice box + combat). */
export function playtestPool(settings: PlaytestSettings): DicePoolEntry[] {
  const pool: DicePoolEntry[] = []
  if (settings.redDiceCount > 0) {
    pool.push({ color: 'red', count: settings.redDiceCount })
  }
  if (settings.blackDiceCount > 0) {
    pool.push({ color: 'black', count: settings.blackDiceCount })
  }
  if (settings.blueDiceCount > 0) {
    pool.push({ color: 'blue', count: settings.blueDiceCount })
  }
  if (settings.greenDiceCount > 0) {
    pool.push({ color: 'green', count: settings.greenDiceCount })
  }
  return pool
}

export function weaponAttackPool(weaponId: string): readonly DicePoolEntry[] {
  const weapon = WEAPON_DEFS[weaponId]
  if (!weapon) throw new Error(`Unknown weapon: ${weaponId}`)
  return weapon.dice
}

export function summarizeRolls(rolls: readonly RolledFace[]): RollSummary {
  const summary: RollSummary = {
    totalDamage: 0,
    criticals: 0,
    precision: 0,
    poise: 0,
    blanks: 0,
    hits: 0,
    doubleHits: 0,
    rerolls: 0,
    locks: 0,
    commits: 0,
    specials: 0,
    wilds: 0,
  }
  for (const r of rolls) {
    summary.totalDamage += r.damage
    if (r.isCritical) summary.criticals++
    if (r.grantsPrecision) summary.precision++
    if (r.grantsPoise) summary.poise++
    if (r.symbol === 'blank') summary.blanks++
    if (r.symbol === 'hit' || r.symbol === 'hitPoise') summary.hits++
    if (r.symbol === 'doubleHit') summary.doubleHits++
    if (r.symbol === 'reroll') summary.rerolls++
    if (r.symbol === 'lock') summary.locks++
    if (r.symbol === 'commit') summary.commits++
    if (r.symbol === 'special') summary.specials++
    if (r.symbol === 'wild') summary.wilds++
  }
  return summary
}

export function totalDamage(rolls: readonly RolledFace[]): number {
  return summarizeRolls(rolls).totalDamage
}
