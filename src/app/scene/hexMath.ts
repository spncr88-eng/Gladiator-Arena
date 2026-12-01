import type { HexCoord } from '../../data'

export { hexesInRadius, hexKey } from '../../rules'

/** Flat-top axial → world XZ (Y up in Three.js). */
export function hexToWorld(
  { q, r }: HexCoord,
  size: number,
): [number, number, number] {
  const x = size * ((3 / 2) * q)
  const z = size * ((Math.sqrt(3) / 2) * q + Math.sqrt(3) * r)
  return [x, 0, z]
}
