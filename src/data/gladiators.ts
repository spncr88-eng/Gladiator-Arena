export type TeamId = 'A' | 'B'

export type GladiatorDef = {
  id: string
  name: string
  team: TeamId
  /**
   * Attribute pools. Attack dice come from weapons, not the red count.
   * Move is MOVE_ALLOWANCE. Initiative comes from the locked tactics card.
   */
  red: number
  black: number
  blue: number
  weaponId: string
  accent: string
}

/** 1v1 playtest roster. */
export const GLADIATOR_DEFS: readonly GladiatorDef[] = [
  {
    id: 'gla-a1',
    name: 'Marcus',
    team: 'A',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#f0c040',
  },
  {
    id: 'gla-b1',
    name: 'Cassius',
    team: 'B',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#60c0e0',
  },
] as const

export const TEAM_COLORS: Record<TeamId, string> = {
  A: '#c4392b',
  B: '#2b5fc4',
}
