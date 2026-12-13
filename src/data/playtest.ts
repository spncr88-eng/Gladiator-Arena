import { gladiatorCardHealth } from './gladiatorCardHealth'
import type { GoldDistributionId, RedDistributionId } from './dice'

/** Tunable combat experiment knobs (UI + rules). */
export type PlaytestSettings = {
  /** Red power die face table (default E). */
  redDistribution: RedDistributionId
  /**
   * Stored for the existing tray toggle. Both ids roll the Steel table.
   */
  goldDistribution: GoldDistributionId
  /** How many red Power dice to roll (0–8). */
  redDiceCount: number
  /** How many blue Finesse dice to roll (0–8). */
  blueDiceCount: number
  /** How many black Martial dice to roll (0–8). */
  blackDiceCount: number
  /** How many green Weapon Mastery dice to roll (0–8). */
  greenDiceCount: number
  /** Wood defense dice (0–8). */
  woodDiceCount: number
  /** Bronze defense dice (0–8). */
  bronzeDiceCount: number
  /**
   * Iron defense dice (0–8). Color id remains `silver` for roll wiring.
   */
  silverDiceCount: number
  /**
   * Steel defense dice (0–8). Color id remains `gold` for roll wiring.
   */
  goldDiceCount: number
  /** Jump-menu movement practice. Not a match rule. */
  freeMovement?: boolean
  /** Combat practice: free movement plus an adjacent-enemy attack. */
  combatPractice?: boolean
}

/**
 * Temporary green-ability safeguards for playtesting.
 * Easy to retune without touching resolution code paths.
 */
export type GreenAbilityConfig = {
  /** Each die may be voluntarily rerolled at most this many times. */
  maxVoluntaryRerollsPerDie: number
  /** Each green ability result may be consumed this many times (1 = once). */
  maxAbilityConsumptions: number
  /** Max Commit activations per attack (blocks recursive bonus rolls). */
  maxCommitPerAttack: number
  /** Stamina spent when Commit is activated. */
  commitStaminaCost: number
}

/**
 * Temporary blue-ability safeguards / undecided rules knobs.
 */
export type BlueAbilityConfig = {
  /** Each blue ability result may be consumed this many times. */
  maxAbilityConsumptions: number
  /** Combined Kick push distance cap (hexes) for initial testing. */
  maxKickHexes: number
  /** Stamina removed from target when any Kick resolves (not multiplied). */
  kickStaminaLoss: number
  /** Damage on wall / gladiator collision (once; not multiplied by kicks). */
  collisionDamage: number
  /** Stamina regained per Recover face. */
  recoverStaminaGain: number
}

export const DEFAULT_GREEN_ABILITY_CONFIG: GreenAbilityConfig = {
  maxVoluntaryRerollsPerDie: 1,
  maxAbilityConsumptions: 1,
  maxCommitPerAttack: 1,
  commitStaminaCost: 1,
}

export const DEFAULT_BLUE_ABILITY_CONFIG: BlueAbilityConfig = {
  maxAbilityConsumptions: 1,
  maxKickHexes: 2,
  kickStaminaLoss: 1,
  collisionDamage: 1,
  recoverStaminaGain: 1,
}

export const DEFAULT_PLAYTEST: PlaytestSettings = {
  redDistribution: 'E',
  goldDistribution: 'doubleHeavy',
  redDiceCount: 3,
  blueDiceCount: 0,
  blackDiceCount: 0,
  greenDiceCount: 0,
  woodDiceCount: 0,
  bronzeDiceCount: 0,
  silverDiceCount: 0,
  goldDiceCount: 0,
}

export const HEALTH_DEFAULTS = {
  max: gladiatorCardHealth(),
  start: gladiatorCardHealth(),
} as const

export function clampDiceCount(n: number, max = 8): number {
  return Math.min(max, Math.max(0, Math.round(n)))
}

/** @deprecated use clampDiceCount */
export function clampRedDiceCount(n: number): number {
  return clampDiceCount(n, 8)
}

export function offensiveDiceTotal(settings: PlaytestSettings): number {
  return (
    settings.redDiceCount +
    settings.blackDiceCount +
    settings.blueDiceCount +
    settings.greenDiceCount
  )
}

export function armorDiceTotal(settings: PlaytestSettings): number {
  return (
    settings.woodDiceCount +
    settings.bronzeDiceCount +
    settings.silverDiceCount +
    settings.goldDiceCount
  )
}
