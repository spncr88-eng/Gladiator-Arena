import type { RedDistributionId } from './dice'

/** Tunable combat experiment knobs (UI + rules). */
export type PlaytestSettings = {
  /** Red power die face table (default E). */
  redDistribution: RedDistributionId
  /** How many red Power dice to roll (0–8). */
  redDiceCount: number
  /** How many blue Finesse dice to roll (0–8). */
  blueDiceCount: number
  /** How many black Martial dice to roll (0–8). */
  blackDiceCount: number
  /** How many green Weapon Mastery dice to roll (0–8). */
  greenDiceCount: number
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

export const DEFAULT_GREEN_ABILITY_CONFIG: GreenAbilityConfig = {
  maxVoluntaryRerollsPerDie: 1,
  maxAbilityConsumptions: 1,
  maxCommitPerAttack: 1,
  commitStaminaCost: 1,
}

export const DEFAULT_PLAYTEST: PlaytestSettings = {
  redDistribution: 'E',
  redDiceCount: 3,
  blueDiceCount: 0,
  blackDiceCount: 0,
  greenDiceCount: 0,
}

export const HEALTH_DEFAULTS = {
  max: 6,
  start: 6,
} as const

export function clampDiceCount(n: number, max = 8): number {
  return Math.min(max, Math.max(0, Math.round(n)))
}

/** @deprecated use clampDiceCount */
export function clampRedDiceCount(n: number): number {
  return clampDiceCount(n, 8)
}
