/**
 * Custom combat dice — Armada-inspired D8s.
 * Geometry / materials / animation live under app/dice; this module is pure data.
 */

export type OffensiveDieColor = 'red' | 'black' | 'blue' | 'green'
export type ArmorDieColor = 'bronze' | 'silver' | 'gold'
export type DieColor = OffensiveDieColor | ArmorDieColor

export const OFFENSIVE_DIE_COLORS: readonly OffensiveDieColor[] = [
  'red',
  'black',
  'blue',
  'green',
] as const

export const ARMOR_DIE_COLORS: readonly ArmorDieColor[] = [
  'bronze',
  'silver',
  'gold',
] as const

export function isArmorDieColor(color: DieColor): color is ArmorDieColor {
  return color === 'bronze' || color === 'silver' || color === 'gold'
}

export function isOffensiveDieColor(color: DieColor): color is OffensiveDieColor {
  return !isArmorDieColor(color)
}

export type FaceSymbol =
  | 'blank'
  | 'hit'
  | 'doubleHit'
  | 'critical'
  | 'precision'
  | 'recover'
  | 'kick'
  | 'sand'
  | 'instinct'
  | 'reroll'
  | 'lock'
  | 'commit'
  | 'special'
  | 'wild'
  | 'shield'
  | 'doubleShield'

export type DieFace = {
  symbol: FaceSymbol
  /** Raw HP damage for offensive faces (crit currently = 1). */
  damage: number
  /** Armor absorption (Shield = 1, Double Shield = 2). */
  protection?: number
  /** Distinct tactical flags (effects deferred / ability hooks). */
  grantsPrecision?: boolean
  isCritical?: boolean
}

export type RedDistributionId = 'C' | 'D' | 'E'

/** Gold armor face-table options under playtest. */
export type GoldDistributionId = 'doubleHeavy' | 'singleHeavy'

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
const RECOVER: DieFace = { symbol: 'recover', damage: 0 }
const KICK: DieFace = { symbol: 'kick', damage: 0 }
const SAND: DieFace = { symbol: 'sand', damage: 0 }
const INSTINCT: DieFace = { symbol: 'instinct', damage: 0 }
const REROLL: DieFace = { symbol: 'reroll', damage: 0 }
const LOCK: DieFace = { symbol: 'lock', damage: 0 }
const COMMIT: DieFace = { symbol: 'commit', damage: 0 }
const SPECIAL: DieFace = { symbol: 'special', damage: 0 }
const WILD: DieFace = { symbol: 'wild', damage: 0 }
const SHIELD: DieFace = { symbol: 'shield', damage: 0, protection: 1 }
const DOUBLE_SHIELD: DieFace = {
  symbol: 'doubleShield',
  damage: 0,
  protection: 2,
}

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
 * Blue Finesse D8 — personal skill / fight manipulation (no weapon damage).
 * 2 Recover · 2 Precision · 2 Kick · 1 Sand · 1 Instinct
 */
export const BLUE_FINESSE_DISTRIBUTION: readonly DieFace[] = [
  RECOVER,
  RECOVER,
  PRECISION,
  PRECISION,
  KICK,
  KICK,
  SAND,
  INSTINCT,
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

/** Bronze armor — Blank ×4 · Shield ×4 · avg protection 0.50 */
export const BRONZE_ARMOR_DISTRIBUTION: readonly DieFace[] = [
  BLANK,
  BLANK,
  BLANK,
  BLANK,
  SHIELD,
  SHIELD,
  SHIELD,
  SHIELD,
]

/** Silver armor — Blank ×3 · Shield ×5 · avg protection 0.625 */
export const SILVER_ARMOR_DISTRIBUTION: readonly DieFace[] = [
  BLANK,
  BLANK,
  BLANK,
  SHIELD,
  SHIELD,
  SHIELD,
  SHIELD,
  SHIELD,
]

/**
 * Gold A (default) — Blank ×3 · Shield ×3 · Double Shield ×2
 * avg protection 0.875
 */
export const GOLD_ARMOR_DOUBLE_HEAVY: readonly DieFace[] = [
  BLANK,
  BLANK,
  BLANK,
  SHIELD,
  SHIELD,
  SHIELD,
  DOUBLE_SHIELD,
  DOUBLE_SHIELD,
]

/**
 * Gold B (alt) — Blank ×3 · Shield ×4 · Double Shield ×1
 * avg protection 0.75
 */
export const GOLD_ARMOR_SINGLE_HEAVY: readonly DieFace[] = [
  BLANK,
  BLANK,
  BLANK,
  SHIELD,
  SHIELD,
  SHIELD,
  SHIELD,
  DOUBLE_SHIELD,
]

export const GOLD_DISTRIBUTIONS: Record<
  GoldDistributionId,
  readonly DieFace[]
> = {
  doubleHeavy: GOLD_ARMOR_DOUBLE_HEAVY,
  singleHeavy: GOLD_ARMOR_SINGLE_HEAVY,
}

export const DIE_COLOR_LABELS: Record<DieColor, string> = {
  red: 'Power',
  blue: 'Finesse',
  black: 'Martial',
  green: 'Mastery',
  bronze: 'Bronze Armor',
  silver: 'Silver Armor',
  gold: 'Gold Armor',
}

export const FACE_LABELS: Record<FaceSymbol, string> = {
  blank: 'Blank',
  hit: 'Hit',
  doubleHit: 'Double Hit',
  critical: 'Critical',
  precision: 'Precision',
  recover: 'Recover',
  kick: 'Kick',
  sand: 'Sand',
  instinct: 'Instinct',
  reroll: 'Reroll',
  lock: 'Lock',
  commit: 'Commit',
  special: 'Special',
  wild: 'Wild',
  shield: 'Shield',
  doubleShield: 'Double Shield',
}

/** Compact UI glyphs (3D faces use vector art). */
export const FACE_GLYPHS: Record<FaceSymbol, string> = {
  blank: '—',
  hit: '⚔',
  doubleHit: '⚔⚔',
  critical: '✸',
  precision: '🗡️',
  recover: '✚',
  kick: '🦶',
  sand: '⁘',
  instinct: '⧫',
  reroll: '↻',
  lock: '⛨',
  commit: '⚡',
  special: '⚜',
  wild: '✦',
  shield: '🛡',
  doubleShield: '🛡🛡',
}

export const GREEN_ABILITY_SYMBOLS: readonly FaceSymbol[] = [
  'reroll',
  'lock',
  'commit',
  'special',
  'wild',
] as const

export const BLUE_ABILITY_SYMBOLS: readonly FaceSymbol[] = [
  'recover',
  'precision',
  'kick',
  'sand',
  'instinct',
] as const

/** Choices Wild can convert into (not Wild itself). */
export const WILD_CHOICES: readonly FaceSymbol[] = [
  'reroll',
  'lock',
  'commit',
  'special',
] as const

export const COMMIT_COLOR_CHOICES: readonly OffensiveDieColor[] = [
  'red',
  'black',
  'blue',
  'green',
] as const

export const GOLD_DISTRIBUTION_LABELS: Record<GoldDistributionId, string> = {
  doubleHeavy: 'A: 3 blank · 3 shield · 2 double (avg 0.875)',
  singleHeavy: 'B: 3 blank · 4 shield · 1 double (avg 0.75)',
}
