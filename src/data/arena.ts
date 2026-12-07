/** Axial hex coordinate (q, r). */
export type HexCoord = { q: number; r: number }

/**
 * Pre-combat deployment: the two hex columns in front of each 3D gate.
 * Gates sit on world ±X, which is the axial q-axis (not r).
 * Team A = west / min-q gate. Team B = east / max-q gate.
 * Depth 2 = Spencer's "2 straight edges in front of the gate".
 */
export const DEPLOYMENT_ZONE = {
  /** How many edge columns count as deployable. */
  depth: 2,
  /** Axis through the gates (flat-top axial). */
  axis: 'q' as const,
  /** Highlight tint while a team is still placing. */
  colors: {
    A: '#c4392b',
    /** Clearer blue for zone tint + perimeter (less washed). */
    B: '#1f56d8',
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
