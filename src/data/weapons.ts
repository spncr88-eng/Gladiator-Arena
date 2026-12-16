import type { OffensiveDieColor } from './dice'

/** One entry in a weapon's attack pool (supports mixed colors). */
export type DicePoolEntry = {
  color: OffensiveDieColor
  count: number
}

export type WeaponDef = {
  id: string
  name: string
  type?: string
  hands?: 1 | 2
  offhandDice?: readonly DicePoolEntry[]
  /** Attack dice granted by this weapon. */
  dice: readonly DicePoolEntry[]
}

/**
 * Test weapon — red Power by default.
 * Playtest settings can add blue Finesse dice at roll time.
 */
export const TEST_HEAVY_WEAPON: WeaponDef = {
  id: 'test-heavy',
  name: 'Test Heavy',
  dice: [{ color: 'red', count: 3 }],
}

export const WEAPON_DEFS: Record<string, WeaponDef> = {
  [TEST_HEAVY_WEAPON.id]: TEST_HEAVY_WEAPON,
  gladius: { id: 'gladius', name: 'Gladius', type: 'one-handed-sword', hands: 1, dice: [{ color: 'black', count: 3 }], offhandDice: [{ color: 'black', count: 1 }] },
  mace: { id: 'mace', name: 'Mace', type: 'mace', hands: 1, dice: [{ color: 'black', count: 1 }, { color: 'red', count: 2 }], offhandDice: [{ color: 'red', count: 1 }] },
  dagger: { id: 'dagger', name: 'Dagger', type: 'dagger', hands: 1, dice: [{ color: 'white', count: 4 }], offhandDice: [{ color: 'white', count: 2 }] },
  axe: { id: 'axe', name: 'Battle Axe', type: 'axe', hands: 2, dice: [{ color: 'black', count: 2 }, { color: 'red', count: 2 }] },
  greatsword: { id: 'greatsword', name: 'Greatsword', type: 'two-handed-sword', hands: 2, dice: [{ color: 'black', count: 4 }] },
  'war-hammer': { id: 'war-hammer', name: 'War Hammer', type: 'hammer', hands: 2, dice: [{ color: 'red', count: 3 }] },
  spear: { id: 'spear', name: 'Spear', type: 'spear', hands: 2, dice: [{ color: 'black', count: 2 }, { color: 'red', count: 1 }] },
  trident: { id: 'trident', name: 'Trident', type: 'trident', hands: 2, dice: [{ color: 'black', count: 3 }] },
}
