import type { HexCoord } from '../../data'

/** Same order as flat-top neighbor steps. Index 0 is the east-southeast edge. */
const APPROACH: readonly HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
]

/**
 * Which side of the target the attacker stands on.
 * 0..5 matches the flat-top edge that faces the attacker.
 */
export function approachIndex(attacker: HexCoord, target: HexCoord): number {
  const dq = attacker.q - target.q
  const dr = attacker.r - target.r
  const exact = APPROACH.findIndex((step) => step.q === dq && step.r === dr)
  if (exact >= 0) return exact
  let best = 0
  let bestGap = Infinity
  for (let i = 0; i < APPROACH.length; i++) {
    const step = APPROACH[i]!
    const gap = (step.q - dq) ** 2 + (step.r - dr) ** 2
    if (gap < bestGap) {
      bestGap = gap
      best = i
    }
  }
  return best
}

/**
 * Four hex vertices, mirrored across the attacker–target axis.
 * These are anchors for independent reticles, not edges to trace.
 * Both ends of the shared edge are included, and so are both ends of the
 * opposite edge. The two side vertices are left bare.
 */
export function bracketVertices(approach: number): number[] {
  const side = ((approach % 6) + 6) % 6
  return [side, (side + 2) % 6, (side + 3) % 6, (side + 5) % 6]
}

export type XzPoint = { x: number; z: number }

/** Local reticle, +z outward from the hex center. Opening faces the hex. */
export const BRACKET_SHAPE = {
  /** Wider than a hex corner so the mark does not follow the perimeter. */
  openingDeg: 136,
  arm: 0.36,
  /** Outer tip, in hex-radius units. The vertex itself sits at 1. */
  tip: 1.18,
} as const

/** Three-point corner stroke. The bend is not a hex edge. */
export function bracketCenterline(): XzPoint[] {
  const half = (BRACKET_SHAPE.openingDeg * Math.PI) / 180 / 2
  const armEnd = (sign: number): XzPoint => ({
    x: Math.sin(sign * half) * BRACKET_SHAPE.arm,
    z: BRACKET_SHAPE.tip - Math.cos(sign * half) * BRACKET_SHAPE.arm,
  })
  return [armEnd(-1), { x: 0, z: BRACKET_SHAPE.tip }, armEnd(1)]
}

/** Angle between the two arms, in degrees. */
export function bracketOpeningDeg(): number {
  const half = (BRACKET_SHAPE.openingDeg * Math.PI) / 180 / 2
  const a = { x: Math.sin(-half), z: -Math.cos(half) }
  const b = { x: Math.sin(half), z: -Math.cos(half) }
  const dot = a.x * b.x + a.z * b.z
  return (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI
}
