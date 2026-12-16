/** Initial playtest balance. Ability bonuses remain explicit in weaponAttacks.ts. */
export const FOCUS_CONFIG = {
  matchStart: 0,
  /** Temporary head start in Combat mode so both players can test Perfect Guard. */
  playtestStart: 6,
  maximum: 10,
  generation: { attacking: 1, defending: 1 },
  costs: { perfectGuard: 5, ultimateTarget: 10 },
} as const
