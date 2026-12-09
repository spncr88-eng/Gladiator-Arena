export type TeamId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I'

export const TEAM_IDS: readonly TeamId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']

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

/** Playtest roster. One fighter for each table color. */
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
  {
    id: 'gla-c1',
    name: 'Livia',
    team: 'C',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#ffd36a',
  },
  {
    id: 'gla-d1',
    name: 'Brutus',
    team: 'D',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#3ddc84',
  },
  {
    id: 'gla-e1',
    name: 'Talon',
    team: 'E',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#ff9a3c',
  },
  {
    id: 'gla-f1',
    name: 'Titus',
    team: 'F',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#d9a0ff',
  },
  {
    id: 'gla-g1',
    name: 'Decimus',
    team: 'G',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#8eebff',
  },
  {
    id: 'gla-h1',
    name: 'Varro',
    team: 'H',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#ff9ec4',
  },
  {
    id: 'gla-i1',
    name: 'Felix',
    team: 'I',
    red: 3,
    black: 2,
    blue: 2,
    weaponId: 'test-heavy',
    accent: '#f7f7f7',
  },
] as const

export const TEAM_COLOR_NAMES: Record<TeamId, string> = {
  A: 'Red',
  B: 'Blue',
  C: 'Yellow',
  D: 'Green',
  E: 'Orange',
  F: 'Purple',
  G: 'Cyan',
  H: 'Pink',
  I: 'White',
}

export const TEAM_COLORS: Record<TeamId, string> = {
  A: '#c4392b',
  B: '#2b5fc4',
  C: '#e2b000',
  D: '#149446',
  E: '#ff6a00',
  F: '#b44dff',
  G: '#00d4ff',
  H: '#ff4d9a',
  I: '#f4f4f4',
}
