/** Printed initiative numbers on the seven tactics cards. Higher acts with initiative. */
export const TACTIC_VALUES = {
  haste: 4,
  sprint: 3,
  footwork: 2,
  counterattack: 1,
  concentration: 0,
  'defensive-stance': 0,
  walk: 0,
} as const

export const TACTIC_TITLES: Record<keyof typeof TACTIC_VALUES, string> = {
  haste: 'Haste',
  sprint: 'Sprint',
  footwork: 'Footwork',
  counterattack: 'Counterattack',
  concentration: 'Concentration',
  'defensive-stance': 'Defensive Stance',
  walk: 'Walk',
}

export type TacticKey = keyof typeof TACTIC_VALUES

function tacticKey(id: string): TacticKey | null {
  const key = id.startsWith('tactic-') ? id.slice('tactic-'.length) : id
  return key in TACTIC_VALUES ? (key as TacticKey) : null
}

export function tacticValue(id: string): number | null {
  const key = tacticKey(id)
  return key ? TACTIC_VALUES[key] : null
}

export function tacticTitle(id: string): string | null {
  const key = tacticKey(id)
  return key ? TACTIC_TITLES[key] : null
}
