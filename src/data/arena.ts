/** Axial hex coordinate (q, r). */
export type HexCoord = { q: number; r: number }

/**
 * Pre-combat deployment: the two flat-top rows in front of each gate.
 * Team A = far / negative-r edge (red). Team B = near / positive-r edge (blue).
 * Depth 2 matches Spencer's "2 straight edges in front of the gate" sketch.
 */
export const DEPLOYMENT_ZONE = {
  /** How many edge rows count as deployable. */
  depth: 2,
  /** Highlight tint while a team is still placing. */
  colors: {
    A: '#c4392b',
    B: '#2b5fc4',
  },
} as const

/** Arena layout and spawn points. */
export const ARENA_CONFIG = {
  /** Flat hex radius (distance from center). */
  radius: 4,
  /** World units from hex center to flat edge. */
  hexSize: 1,
  /**
   * 1v1 starting positions (center staging for free table / pre-deploy).
   * Deployment phase relocates each fighter into their gate zone.
   */
  spawns: {
    'gla-a1': { q: -1, r: 0 },
    'gla-b1': { q: 1, r: 0 },
  } satisfies Record<string, HexCoord>,
} as const

export type ArenaConfig = typeof ARENA_CONFIG
