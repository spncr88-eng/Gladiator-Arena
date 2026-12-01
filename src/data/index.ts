export { GLADIATOR_DEFS, TEAM_COLORS, type GladiatorDef, type TeamId } from './gladiators'
export { STAMINA_CONFIG, type StaminaConfig } from './stamina'
export { ARENA_CONFIG, type ArenaConfig, type HexCoord } from './arena'
export {
  RED_DISTRIBUTIONS,
  RED_DISTRIBUTION_C,
  RED_DISTRIBUTION_D,
  RED_DISTRIBUTION_E,
  BLUE_FINESSE_DISTRIBUTION,
  BLACK_MARTIAL_DISTRIBUTION,
  GREEN_MASTERY_DISTRIBUTION,
  DIE_COLOR_LABELS,
  FACE_LABELS,
  FACE_GLYPHS,
  GREEN_ABILITY_SYMBOLS,
  WILD_CHOICES,
  COMMIT_COLOR_CHOICES,
  type DieColor,
  type DieFace,
  type FaceSymbol,
  type RedDistributionId,
} from './dice'
export { facesForColor } from './faces'
export {
  TEST_HEAVY_WEAPON,
  WEAPON_DEFS,
  type WeaponDef,
  type DicePoolEntry,
} from './weapons'
export {
  DEFAULT_PLAYTEST,
  DEFAULT_GREEN_ABILITY_CONFIG,
  HEALTH_DEFAULTS,
  clampDiceCount,
  clampRedDiceCount,
  type PlaytestSettings,
  type GreenAbilityConfig,
} from './playtest'
