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

/** Round fractional cube coords to the nearest hex. */
function cubeRound(fracQ: number, fracR: number, fracS: number): HexCoord {
  let q = Math.round(fracQ)
  let r = Math.round(fracR)
  let s = Math.round(fracS)
  const dq = Math.abs(q - fracQ)
  const dr = Math.abs(r - fracR)
  const ds = Math.abs(s - fracS)
  if (dq > dr && dq > ds) q = -r - s
  else if (dr > ds) r = -q - s
  return { q, r }
}

/** World XZ → nearest flat-top axial hex. */
export function worldToHex(
  x: number,
  z: number,
  size: number,
): HexCoord {
  const q = ((2 / 3) * x) / size
  const r = ((-1 / 3) * x + (Math.sqrt(3) / 3) * z) / size
  const s = -q - r
  return cubeRound(q, r, s)
}
