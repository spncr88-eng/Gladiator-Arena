import * as THREE from 'three'

/** Ideal hex art radius in UV units (236/512) from the original texture pack. */
export const STONE_UV_RADIUS = 236 / 512

/**
 * Shared tile metrics for the original-stone test.
 * Outer scale / UV formula stay fixed so hex artwork alignment is unchanged.
 */
export const TILE_METRICS = {
  /** Outer corner radius as fraction of cell radius — keep for seam alignment. */
  outerScale: 0.985,
  /** Bevel width — chamfer wide enough to catch sun at gameplay camera. */
  bevelScale: 0.045,
  /** Full tile thickness (bottom → top) so sides read from gameplay cam. */
  heightScale: 0.08,
  /** Shallower drop → flatter chamfer that picks up the key light. */
  bevelDrop: 0.55,
} as const

export type BeveledHexOptions = {
  outerScale?: number
  bevelScale?: number
  heightScale?: number
  bevelDrop?: number
}

/** World Y of the flat tile top when the mesh is placed at y = 0 (bottom on ground). */
export function tileSurfaceY(
  cellRadius: number,
  options: BeveledHexOptions = {},
): number {
  return cellRadius * (options.heightScale ?? TILE_METRICS.heightScale)
}

/**
 * Flat-top hex prism with a narrow top bevel.
 * Local space: Y up, bottom at y=0, top at `height`, flat-top in XZ (right at +X).
 * Top-face UVs follow the texture pack (radius = top face after bevel).
 * Material groups: 0 = top+bevel (stone map), 1 = sides (neutral).
 */
export function createBeveledFlatTopHexGeometry(
  cellRadius: number,
  options: BeveledHexOptions = {},
): THREE.BufferGeometry {
  const outerR = cellRadius * (options.outerScale ?? TILE_METRICS.outerScale)
  const bevel = cellRadius * (options.bevelScale ?? TILE_METRICS.bevelScale)
  const height = cellRadius * (options.heightScale ?? TILE_METRICS.heightScale)
  const bevelDrop = options.bevelDrop ?? TILE_METRICS.bevelDrop
  const topR = Math.max(outerR - bevel, cellRadius * 0.95)
  const yTop = height
  const yBevel = height - bevel * bevelDrop
  const yBottom = 0

  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const index: number[] = []

  const pushVertex = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
  ) => {
    positions.push(x, y, z)
    normals.push(nx, ny, nz)
    uvs.push(u, v)
    return positions.length / 3 - 1
  }

  const topUv = (x: number, z: number) => ({
    u: 0.5 + STONE_UV_RADIUS * (x / topR),
    v: 0.5 - STONE_UV_RADIUS * (z / topR),
  })

  /** Flat-top corner i (0=right), CCW when viewed from +Y. */
  const corner = (r: number, i: number) => {
    const a = (i * Math.PI) / 3
    return { x: r * Math.cos(a), z: -r * Math.sin(a) }
  }

  // --- Top face (group 0) ---
  const centerIdx = pushVertex(0, yTop, 0, 0, 1, 0, 0.5, 0.5)
  const topRing: number[] = []
  for (let i = 0; i < 6; i++) {
    const { x, z } = corner(topR, i)
    const { u, v } = topUv(x, z)
    topRing.push(pushVertex(x, yTop, z, 0, 1, 0, u, v))
  }
  for (let i = 0; i < 6; i++) {
    index.push(centerIdx, topRing[i], topRing[(i + 1) % 6])
  }
  const topCount = index.length

  // --- Bevel ring (group 0): outward-leaning normals catch sunlight ---
  for (let i = 0; i < 6; i++) {
    const i1 = (i + 1) % 6
    const inner0 = corner(topR, i)
    const inner1 = corner(topR, i1)
    const outer0 = corner(outerR, i)
    const outer1 = corner(outerR, i1)

    const uvI0 = topUv(inner0.x, inner0.z)
    const uvI1 = topUv(inner1.x, inner1.z)
    const uvO0 = topUv((outer0.x / outerR) * topR, (outer0.z / outerR) * topR)
    const uvO1 = topUv((outer1.x / outerR) * topR, (outer1.z / outerR) * topR)

    // Face normal from the bevel quad (catches warm key light)
    const e1x = inner1.x - inner0.x
    const e1y = 0
    const e1z = inner1.z - inner0.z
    const e2x = outer0.x - inner0.x
    const e2y = yBevel - yTop
    const e2z = outer0.z - inner0.z
    let nx = e1y * e2z - e1z * e2y
    let ny = e1z * e2x - e1x * e2z
    let nz = e1x * e2y - e1y * e2x
    // Ensure outward (away from center)
    const midX = (inner0.x + outer0.x + inner1.x + outer1.x) * 0.25
    const midZ = (inner0.z + outer0.z + inner1.z + outer1.z) * 0.25
    if (nx * midX + nz * midZ < 0) {
      nx = -nx
      ny = -ny
      nz = -nz
    }
    const nl = Math.hypot(nx, ny, nz) || 1
    nx /= nl
    ny /= nl
    nz /= nl

    const a = pushVertex(inner0.x, yTop, inner0.z, nx, ny, nz, uvI0.u, uvI0.v)
    const b = pushVertex(inner1.x, yTop, inner1.z, nx, ny, nz, uvI1.u, uvI1.v)
    const c = pushVertex(outer1.x, yBevel, outer1.z, nx, ny, nz, uvO1.u, uvO1.v)
    const d = pushVertex(outer0.x, yBevel, outer0.z, nx, ny, nz, uvO0.u, uvO0.v)
    index.push(a, d, b, b, d, c)
  }
  const bevelCount = index.length - topCount

  // --- Sides (group 1) ---
  const sideStartIndex = index.length
  for (let i = 0; i < 6; i++) {
    const i1 = (i + 1) % 6
    const p0 = corner(outerR, i)
    const p1 = corner(outerR, i1)
    const nx = (p0.x + p1.x) * 0.5
    const nz = (p0.z + p1.z) * 0.5
    const nl = Math.hypot(nx, nz) || 1
    const nnx = nx / nl
    const nnz = nz / nl

    const a = pushVertex(p0.x, yBevel, p0.z, nnx, 0, nnz, 0, 1)
    const b = pushVertex(p1.x, yBevel, p1.z, nnx, 0, nnz, 1, 1)
    const c = pushVertex(p1.x, yBottom, p1.z, nnx, 0, nnz, 1, 0)
    const d = pushVertex(p0.x, yBottom, p0.z, nnx, 0, nnz, 0, 0)
    index.push(a, d, b, b, d, c)
  }
  const sideCount = index.length - sideStartIndex

  // Bottom face (group 1)
  const botCenter = pushVertex(0, yBottom, 0, 0, -1, 0, 0.5, 0.5)
  const botRing: number[] = []
  for (let i = 0; i < 6; i++) {
    const { x, z } = corner(outerR, i)
    botRing.push(pushVertex(x, yBottom, z, 0, -1, 0, 0, 0))
  }
  for (let i = 0; i < 6; i++) {
    index.push(botCenter, botRing[(i + 1) % 6], botRing[i])
  }
  const bottomCount = index.length - sideStartIndex - sideCount

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)

  geometry.addGroup(0, topCount + bevelCount, 0)
  geometry.addGroup(sideStartIndex, sideCount + bottomCount, 1)

  geometry.computeBoundingSphere()
  return geometry
}

/** Rotate top-face UVs about (0.5, 0.5) by `steps` × 60°. */
export function rotateHexUvs(
  geometry: THREE.BufferGeometry,
  steps: number,
): THREE.BufferGeometry {
  const geo = geometry.clone()
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  const normal = geo.getAttribute('normal') as THREE.BufferAttribute
  const angle = ((steps % 6) * Math.PI) / 3
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i) < 0.15) continue
    const u = uv.getX(i) - 0.5
    const v = uv.getY(i) - 0.5
    uv.setXY(i, 0.5 + u * c - v * s, 0.5 + u * s + v * c)
  }
  uv.needsUpdate = true
  return geo
}
