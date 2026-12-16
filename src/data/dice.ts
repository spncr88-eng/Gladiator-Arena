/**
 * Custom combat dice — Armada-inspired D8s.
 * Geometry / materials / animation live under app/dice; this module is pure data.
 */

export type OffensiveDieColor = 'red' | 'black' | 'white' | 'blue' | 'green'
/** Tray still uses silver/gold ids for Iron/Steel rolls; wood is first-class. */
export type ArmorDieColor = 'wood' | 'bronze' | 'silver' | 'gold'
export type DieColor = OffensiveDieColor | ArmorDieColor

export const OFFENSIVE_DIE_COLORS: readonly OffensiveDieColor[] = [
  'red',
  'black',
  'blue',
  'green',
] as const

export const ARMOR_DIE_COLORS: readonly ArmorDieColor[] = [
  'wood',
  'bronze',
  'silver',
  'gold',
] as const

export function isArmorDieColor(color: DieColor): color is ArmorDieColor {
  return (
    color === 'wood' ||
    color === 'bronze' ||
    color === 'silver' ||
    color === 'gold'
  )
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

export type DefenseDieId = 'wood' | 'bronze' | 'iron' | 'steel'

function defenseTable(
  blanks: number,
  shields: number,
  doubleShields: number,
): readonly DieFace[] {
  return [
    ...Array.from({ length: blanks }, () => BLANK),
    ...Array.from({ length: shields }, () => SHIELD),
    ...Array.from({ length: doubleShields }, () => DOUBLE_SHIELD),
  ]
}

/**
 * Rulebook page 12 — Defense Dice. Eight faces: blank / shield / double shield.
 * Wood 4/4/0 · Bronze 3/5/0 · Iron 2/6/0 · Steel 2/4/2 (approved December 12).
 */
export const WOOD_DEFENSE_DISTRIBUTION = defenseTable(4, 4, 0)
export const BRONZE_DEFENSE_DISTRIBUTION = defenseTable(3, 5, 0)
export const IRON_DEFENSE_DISTRIBUTION = defenseTable(2, 6, 0)
export const STEEL_DEFENSE_DISTRIBUTION = defenseTable(2, 4, 2)

export const DEFENSE_DISTRIBUTIONS: Record<
  DefenseDieId,
  readonly DieFace[]
> = {
  wood: WOOD_DEFENSE_DISTRIBUTION,
  bronze: BRONZE_DEFENSE_DISTRIBUTION,
  iron: IRON_DEFENSE_DISTRIBUTION,
  steel: STEEL_DEFENSE_DISTRIBUTION,
}

/** Bronze defense — Blank ×3 · Shield ×5 · avg protection 0.625 */
export const BRONZE_ARMOR_DISTRIBUTION = BRONZE_DEFENSE_DISTRIBUTION

/**
 * The silver color id now rolls the Iron table.
 * The rendered die stays silver until Wood/Iron/Steel art exists.
 */
export const SILVER_ARMOR_DISTRIBUTION = IRON_DEFENSE_DISTRIBUTION

/**
 * Both former gold tables now roll Steel.
 * Gold A/B remain as ids so the existing tray control still typechecks.
 */
export const GOLD_ARMOR_DOUBLE_HEAVY = STEEL_DEFENSE_DISTRIBUTION
export const GOLD_ARMOR_SINGLE_HEAVY = STEEL_DEFENSE_DISTRIBUTION

export const GOLD_DISTRIBUTIONS: Record<
  GoldDistributionId,
  readonly DieFace[]
> = {
  doubleHeavy: GOLD_ARMOR_DOUBLE_HEAVY,
  singleHeavy: GOLD_ARMOR_SINGLE_HEAVY,
}

export const DIE_COLOR_LABELS: Record<DieColor, string> = {
  white: 'Dagger',
  red: 'Power',
  blue: 'Finesse',
  black: 'Martial',
  green: 'Mastery',
  wood: 'Wood Defense',
  bronze: 'Bronze Defense',
  silver: 'Iron Defense',
  gold: 'Steel Defense',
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
  doubleHeavy: 'Steel: 2 blank · 4 shield · 2 double (avg 1.0)',
  singleHeavy: 'Steel: 2 blank · 4 shield · 2 double (avg 1.0)',
}
