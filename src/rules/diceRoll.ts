import {
  facesForColor,
  isArmorDieColor,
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
  protection: number
  grantsPrecision: boolean
  isCritical: boolean
  /** Index into the color's 8-face table (for matching 3D orientation). */
  faceIndex: number
}

export type RollSummary = {
  totalDamage: number
  totalProtection: number
  criticals: number
  precision: number
  blanks: number
  hits: number
  doubleHits: number
  recovers: number
  kicks: number
  sands: number
  instincts: number
  rerolls: number
  locks: number
  commits: number
  specials: number
  wilds: number
  shields: number
  doubleShields: number
}

export function rollCustomDie(
  color: DieColor,
  settings: PlaytestSettings,
  rng: Rng,
): RolledFace {
  const faces = facesForColor(
    color,
    settings.redDistribution,
    settings.goldDistribution,
  )
  if (faces.length !== 8) {
    throw new Error(`Expected 8 faces, got ${faces.length}`)
  }
  const faceIndex = rng.int(0, faces.length - 1)
  const face = faces[faceIndex]!
  return {
    color,
    symbol: face.symbol,
    damage: face.damage,
    protection: face.protection ?? 0,
    grantsPrecision: !!face.grantsPrecision,
    isCritical: !!face.isCritical,
    faceIndex,
  }
}

/**
 * Resolve a mixed pool. Playtest counts drive the dice box + combat when set.
 */
export function rollDicePool(
  pool: readonly DicePoolEntry[] | readonly { color: DieColor; count: number }[],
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

/** Offensive roll pool from playtest color counts (dice box + combat). */
export function playtestPool(
  settings: PlaytestSettings,
): { color: DieColor; count: number }[] {
  const pool: { color: DieColor; count: number }[] = []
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

/**
 * Armor roll pool from playtest counts.
 * Wood / Bronze roll their tables. Silver count → Iron. Gold count → Steel.
 */
export function playtestArmorPool(
  settings: PlaytestSettings,
): { color: DieColor; count: number }[] {
  const pool: { color: DieColor; count: number }[] = []
  if (settings.woodDiceCount > 0) {
    pool.push({ color: 'wood', count: settings.woodDiceCount })
  }
  if (settings.bronzeDiceCount > 0) {
    pool.push({ color: 'bronze', count: settings.bronzeDiceCount })
  }
  if (settings.silverDiceCount > 0) {
    pool.push({ color: 'silver', count: settings.silverDiceCount })
  }
  if (settings.goldDiceCount > 0) {
    pool.push({ color: 'gold', count: settings.goldDiceCount })
  }
  return pool
}

/** Combined offensive + armor pool for the dice testing tray. */
export function playtestAllPool(
  settings: PlaytestSettings,
): { color: DieColor; count: number }[] {
  return [...playtestPool(settings), ...playtestArmorPool(settings)]
}

export function weaponAttackPool(weaponId: string): readonly DicePoolEntry[] {
  const weapon = WEAPON_DEFS[weaponId]
  if (!weapon) throw new Error(`Unknown weapon: ${weaponId}`)
  return weapon.dice
}

export function summarizeRolls(rolls: readonly RolledFace[]): RollSummary {
  const summary: RollSummary = {
    totalDamage: 0,
    totalProtection: 0,
    criticals: 0,
    precision: 0,
    blanks: 0,
    hits: 0,
    doubleHits: 0,
    recovers: 0,
    kicks: 0,
    sands: 0,
    instincts: 0,
    rerolls: 0,
    locks: 0,
    commits: 0,
    specials: 0,
    wilds: 0,
    shields: 0,
    doubleShields: 0,
  }
  for (const r of rolls) {
    summary.totalDamage += r.damage
    summary.totalProtection += r.protection
    if (r.isCritical) summary.criticals++
    if (r.grantsPrecision) summary.precision++
    if (r.symbol === 'blank') summary.blanks++
    if (r.symbol === 'hit') summary.hits++
    if (r.symbol === 'doubleHit') summary.doubleHits++
    if (r.symbol === 'recover') summary.recovers++
    if (r.symbol === 'kick') summary.kicks++
    if (r.symbol === 'sand') summary.sands++
    if (r.symbol === 'instinct') summary.instincts++
    if (r.symbol === 'reroll') summary.rerolls++
    if (r.symbol === 'lock') summary.locks++
    if (r.symbol === 'commit') summary.commits++
    if (r.symbol === 'special') summary.specials++
    if (r.symbol === 'wild') summary.wilds++
    if (r.symbol === 'shield') summary.shields++
    if (r.symbol === 'doubleShield') summary.doubleShields++
  }
  return summary
}

export function totalDamage(rolls: readonly RolledFace[]): number {
  return summarizeRolls(rolls).totalDamage
}

export function totalProtection(rolls: readonly RolledFace[]): number {
  return summarizeRolls(rolls).totalProtection
}

export function partitionRolls(rolls: readonly RolledFace[]): {
  offensive: RolledFace[]
  armor: RolledFace[]
} {
  const offensive: RolledFace[] = []
  const armor: RolledFace[] = []
  for (const r of rolls) {
    if (isArmorDieColor(r.color)) armor.push(r)
    else offensive.push(r)
  }
  return { offensive, armor }
}
