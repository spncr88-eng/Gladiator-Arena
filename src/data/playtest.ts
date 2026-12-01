import type { RedDistributionId } from './dice'

/** Tunable combat experiment knobs (UI + rules). */
export type PlaytestSettings = {
  /** Red power die face table (default E). */
  redDistribution: RedDistributionId
  /** How many red Power dice to roll (0–8). */
  redDiceCount: number
  /** How many blue Finesse dice to roll (0–8). */
  blueDiceCount: number
}

export const DEFAULT_PLAYTEST: PlaytestSettings = {
  redDistribution: 'E',
  redDiceCount: 3,
  blueDiceCount: 0,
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
