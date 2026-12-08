/**
 * Stamina defaults.
 * A fighter starts at 4 and at a maximum of 4.
 * That maximum is the fighter's own cap. Training and equipment can raise it above 4.
 * Recovery never passes the fighter's current maximum.
 */
export const STAMINA_CONFIG = {
  /** Starting maximum for a fighter with no stamina bonuses. */
  startingMax: 4,
  matchStart: 4,
  regenPerRound: 1,
  costs: {
    sprint: 1,
    powerAttack: 2,
    dodge: 3,
  },
} as const

export type StaminaConfig = typeof STAMINA_CONFIG
