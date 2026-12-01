/**
 * Custom combat dice — Armada-inspired D8s.
 * Geometry / materials / animation live under app/dice; this module is pure data.
 */

export type DieColor = 'red' | 'blue' | 'black' | 'green'

export type FaceSymbol =
  | 'blank'
  | 'hit'
  | 'doubleHit'
  | 'critical'
  | 'precision'
  | 'poise'
  | 'hitPoise'
  | 'reroll'
  | 'lock'
  | 'commit'
  | 'special'
  | 'wild'

export type DieFace = {
  symbol: FaceSymbol
  /** Raw HP damage for the current ruleset. */
  damage: number
  /** Distinct tactical flags (effects deferred / ability hooks). */
  grantsPrecision?: boolean
  grantsPoise?: boolean
  isCritical?: boolean
}

export type RedDistributionId = 'C' | 'D' | 'E'

const BLANK: DieFace = { symbol: 'blank', damage: 0 }
const HIT: DieFace = { symbol: 'hit', damage: 1 }
const DOUBLE: DieFace = { symbol: 'doubleHit', damage: 2 }
const CRIT: DieFace = {
  symbol: 'critical',
  damage: 1,
  isCritical: true,
}
const PRECISION: DieFace = {
  symbol: 'precision',
  damage: 0,
  grantsPrecision: true,
}
const POISE: DieFace = {
  symbol: 'poise',
  damage: 0,
  grantsPoise: true,
}
const HIT_POISE: DieFace = {
  symbol: 'hitPoise',
  damage: 1,
  grantsPoise: true,
}
const REROLL: DieFace = { symbol: 'reroll', damage: 0 }
const LOCK: DieFace = { symbol: 'lock', damage: 0 }
const COMMIT: DieFace = { symbol: 'commit', damage: 0 }
const SPECIAL: DieFace = { symbol: 'special', damage: 0 }
const WILD: DieFace = { symbol: 'wild', damage: 0 }

/** Option C — 3 blank · 2 hit · 2 double · 1 crit */
export const RED_DISTRIBUTION_C: readonly DieFace[] = [
  BLANK,
  BLANK,
  BLANK,
  HIT,
  HIT,
  DOUBLE,
  DOUBLE,
  CRIT,
]

/** Option D — 2 blank · 3 hit · 2 double · 1 crit */
export const RED_DISTRIBUTION_D: readonly DieFace[] = [
  BLANK,
  BLANK,
  HIT,
  HIT,
  HIT,
  DOUBLE,
  DOUBLE,
  CRIT,
]

/**
 * Option E (default) — powerful / swingy.
 * 3 blank · 1 hit · 3 double · 1 crit · avg damage 1.0
 */
export const RED_DISTRIBUTION_E: readonly DieFace[] = [
  BLANK,
  BLANK,
  BLANK,
  HIT,
  DOUBLE,
  DOUBLE,
  DOUBLE,
  CRIT,
]

export const RED_DISTRIBUTIONS: Record<
  RedDistributionId,
  readonly DieFace[]
> = {
  C: RED_DISTRIBUTION_C,
  D: RED_DISTRIBUTION_D,
  E: RED_DISTRIBUTION_E,
}

/**
 * Blue Finesse D8 — no blanks, no doubles.
 * 4 hit · 1 crit · 1 Precision · 1 Poise · 1 Hit+Poise · avg damage 0.75
 */
export const BLUE_FINESSE_DISTRIBUTION: readonly DieFace[] = [
  HIT,
  HIT,
  HIT,
  HIT,
  CRIT,
  PRECISION,
  POISE,
  HIT_POISE,
]

/**
 * Black Martial D8 — reliable, no doubles.
 * 1 blank · 6 hit · 1 crit · avg damage 0.875
 */
export const BLACK_MARTIAL_DISTRIBUTION: readonly DieFace[] = [
  BLANK,
  HIT,
  HIT,
  HIT,
  HIT,
  HIT,
  HIT,
  CRIT,
]

/**
 * Green Weapon Mastery D8 — utility only (no damage faces).
 * 2 Reroll · 2 Lock · 2 Commit · 1 Special · 1 Wild
 */
export const GREEN_MASTERY_DISTRIBUTION: readonly DieFace[] = [
  REROLL,
  REROLL,
  LOCK,
  LOCK,
  COMMIT,
  COMMIT,
  SPECIAL,
  WILD,
]

export const DIE_COLOR_LABELS: Record<DieColor, string> = {
  red: 'Power',
  blue: 'Finesse',
  black: 'Martial',
  green: 'Mastery',
}

export const FACE_LABELS: Record<FaceSymbol, string> = {
  blank: 'Blank',
  hit: 'Hit',
  doubleHit: 'Double Hit',
  critical: 'Critical',
  precision: 'Precision',
  poise: 'Poise',
  hitPoise: 'Hit + Poise',
  reroll: 'Reroll',
  lock: 'Lock',
  commit: 'Commit',
  special: 'Special',
  wild: 'Wild',
}

/** Compact UI glyphs (3D faces use vector art). */
export const FACE_GLYPHS: Record<FaceSymbol, string> = {
  blank: '—',
  hit: '⚔',
  doubleHit: '⚔⚔',
  critical: '✸',
  precision: '🗡️',
  poise: '↩',
  hitPoise: '⚔↩',
  reroll: '↻',
  lock: '⛨',
  commit: '⚡',
  special: '⚜',
  wild: '✦',
}

export const GREEN_ABILITY_SYMBOLS: readonly FaceSymbol[] = [
  'reroll',
  'lock',
  'commit',
  'special',
  'wild',
] as const

/** Choices Wild can convert into (not Wild itself). */
export const WILD_CHOICES: readonly FaceSymbol[] = [
  'reroll',
  'lock',
  'commit',
  'special',
] as const

export const COMMIT_COLOR_CHOICES: readonly DieColor[] = [
  'red',
  'black',
  'blue',
  'green',
] as const
