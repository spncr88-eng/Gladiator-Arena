/** Stamina defaults — tunable without touching rules code. */
export const STAMINA_CONFIG = {
  max: 4,
  matchStart: 4,
  regenPerRound: 1,
  costs: {
    sprint: 1,
    powerAttack: 2,
    dodge: 3,
  },
} as const

export type StaminaConfig = typeof STAMINA_CONFIG
