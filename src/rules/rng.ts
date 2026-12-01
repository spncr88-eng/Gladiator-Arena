/**
 * Seeded mulberry32 RNG stub. Injectable for tests / replay later.
 * Full engine consumption comes in later milestones.
 */
export type Rng = {
  next(): number
  /** Inclusive integer in [min, max]. */
  int(min: number, max: number): number
}

export function createRng(seed = 1): Rng {
  let s = seed >>> 0
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1))
    },
  }
}
