/** Axial hex coordinate (q, r). */
export type HexCoord = { q: number; r: number }

/**
 * Pre-combat deployment: the two hex columns in front of each 3D gate.
 * Gates sit on world ±X, which is the axial q-axis (not r).
 * Every color uses these two gates: first seated color on west / min-q,
 * second on east / max-q. Extra colors on a side share that whole gate.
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
    B: '#0034ff',
    /** Bright yellow so it stays readable on the sandstone. */
    C: '#ffc400',
    /** Clear green, separate from the floor. */
    D: '#12c24e',
    E: '#ff6a00',
    F: '#b44dff',
    G: '#00d4ff',
    H: '#ff4d9a',
    I: '#f4f4f4',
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
    'gla-c1': { q: 0, r: -2 },
    'gla-d1': { q: 0, r: 2 },
    'gla-e1': { q: 2, r: -2 },
    'gla-f1': { q: -2, r: 2 },
    'gla-g1': { q: 2, r: 2 },
    'gla-h1': { q: -2, r: -2 },
    'gla-i1': { q: 0, r: 1 },
  } satisfies Record<string, HexCoord>,
} as const

export type ArenaConfig = typeof ARENA_CONFIG
