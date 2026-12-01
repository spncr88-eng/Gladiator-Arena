import type { OffensiveDieColor } from './dice'

/** One entry in a weapon's attack pool (supports mixed colors). */
export type DicePoolEntry = {
  color: OffensiveDieColor
  count: number
}

export type WeaponDef = {
  id: string
  name: string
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
}
