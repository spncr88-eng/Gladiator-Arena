import type { HexCoord } from '../data'
import { ARENA_CONFIG } from '../data'

/** Axial neighbor offsets (flat-top / cube-compatible). */
const AXIAL_DIRS: readonly HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
]

export function hexKey({ q, r }: HexCoord): string {
  return `${q},${r}`
}

export function hexEquals(a: HexCoord, b: HexCoord): boolean {
  return a.q === b.q && a.r === b.r
}

/** Cube distance on axial coords. */
export function hexDistance(a: HexCoord, b: HexCoord): number {
  return (
    (Math.abs(a.q - b.q) +
      Math.abs(a.q + a.r - b.q - b.r) +
      Math.abs(a.r - b.r)) /
    2
  )
}

export function hexNeighbors(hex: HexCoord): HexCoord[] {
  return AXIAL_DIRS.map((d) => ({ q: hex.q + d.q, r: hex.r + d.r }))
}

/** True if hex is inside the arena disk (inclusive radius). */
export function inArena(hex: HexCoord, radius = ARENA_CONFIG.radius): boolean {
  return hexDistance({ q: 0, r: 0 }, hex) <= radius
}

export function hexesInRadius(radius: number): HexCoord[] {
  const cells: HexCoord[] = []
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius)
    const r2 = Math.min(radius, -q + radius)
    for (let r = r1; r <= r2; r++) {
      cells.push({ q, r })
    }
  }
  return cells
}
