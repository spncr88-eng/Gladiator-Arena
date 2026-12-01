/** Axial hex coordinate (q, r). */
export type HexCoord = { q: number; r: number }

/** Arena layout and spawn points. */
export const ARENA_CONFIG = {
  /** Flat hex radius (distance from center). */
  radius: 4,
  /** World units from hex center to flat edge. */
  hexSize: 1,
  /**
   * 1v1 starting positions.
   * Temporarily on the seven-hex stone test cluster so bases can be
   * evaluated flush on tile tops (restore outer spawns with full board).
   */
  spawns: {
    'gla-a1': { q: -1, r: 0 },
    'gla-b1': { q: 1, r: 0 },
  } satisfies Record<string, HexCoord>,
} as const

export type ArenaConfig = typeof ARENA_CONFIG
