import * as THREE from 'three'

/** Ideal hex art radius in UV units (236/512) from the original texture pack. */
export const STONE_UV_RADIUS = 236 / 512

/**
 * Shared tile metrics for the original-stone test.
 * Outer scale stays fixed so neighboring hexes keep narrow aligned seams.
 */
export const TILE_METRICS = {
  /**
   * Outer corner radius — tighter to the cell so seams read as narrow
   * sandstone separations, not heavy gray outlines.
   */
  outerScale: 0.992,
  /**
   * Bevel width — keep the thin refined chamfer (no chunky edges).
   */
  bevelScale: 0.016,
  /** Full tile thickness (bottom → top). Unchanged for silhouette. */
  heightScale: 0.08,
  /** Shallower drop keeps a thin light-catching chamfer. */
  bevelDrop: 0.65,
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
 * Local space: Y up, bottom at y=0, top at `height`, flat-top in XZ.
 *
 * Material groups (independent UVs):
 *   0 = flat top  — pack planar UV (stone_top maps)
 *   1 = bevel     — strip UV along each edge (stone_edge map)
 *   2 = sides+bottom — strip UV along each face (stone_edge map)
 */
export function createBeveledFlatTopHexGeometry(
  cellRadius: number,
  options: BeveledHexOptions = {},
): THREE.BufferGeometry {
  const outerR = cellRadius * (options.outerScale ?? TILE_METRICS.outerScale)
  const bevel = cellRadius * (options.bevelScale ?? TILE_METRICS.bevelScale)
  const height = cellRadius * (options.heightScale ?? TILE_METRICS.heightScale)
  const bevelDrop = options.bevelDrop ?? TILE_METRICS.bevelDrop
  const topR = Math.max(outerR - bevel, cellRadius * 0.97)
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

  // Edge length for a regular hex with circumradius outerR equals outerR.
  const edgeLen = outerR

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

  // --- Bevel ring (group 1): strip UVs — u along edge, v across chamfer ---
  const bevelStart = index.length
  for (let i = 0; i < 6; i++) {
    const i1 = (i + 1) % 6
    const inner0 = corner(topR, i)
    const inner1 = corner(topR, i1)
    const outer0 = corner(outerR, i)
    const outer1 = corner(outerR, i1)

    // Face normal from the bevel quad
    const e1x = inner1.x - inner0.x
    const e1z = inner1.z - inner0.z
    const e2x = outer0.x - inner0.x
    const e2y = yBevel - yTop
    const e2z = outer0.z - inner0.z
    let nx = 0 * e2z - e1z * e2y
    let ny = e1z * e2x - e1x * e2z
    let nz = e1x * e2y - 0 * e2x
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

    // World-scaled U along the edge + phase per face (RepeatWrapping on S).
    const uSpan = edgeLen / 1.15
    const u0 = (i * 0.23) % 1
    const u1 = u0 + uSpan
    // Only a thin V band of the edge map — mapping 0..1 across a ~1.6cm
    // chamfer was crushing the whole texture into a blurry smear.
    const bevelWorld = Math.hypot(bevel, bevel * bevelDrop)
    const v0 = 0.08 + (i % 3) * 0.05
    const v1 = v0 + Math.min(0.18, bevelWorld / 0.35)
    const a = pushVertex(inner0.x, yTop, inner0.z, nx, ny, nz, u0, v0)
    const b = pushVertex(inner1.x, yTop, inner1.z, nx, ny, nz, u1, v0)
    const c = pushVertex(outer1.x, yBevel, outer1.z, nx, ny, nz, u1, v1)
    const d = pushVertex(outer0.x, yBevel, outer0.z, nx, ny, nz, u0, v1)
    index.push(a, d, b, b, d, c)
  }
  const bevelCount = index.length - bevelStart

  // --- Sides (group 2): strip UVs — u along edge, v down the face ---
  const sideStart = index.length
  for (let i = 0; i < 6; i++) {
    const i1 = (i + 1) % 6
    const p0 = corner(outerR, i)
    const p1 = corner(outerR, i1)
    const nx = (p0.x + p1.x) * 0.5
    const nz = (p0.z + p1.z) * 0.5
    const nl = Math.hypot(nx, nz) || 1
    const nnx = nx / nl
    const nnz = nz / nl

    const uSpan = edgeLen / 1.15
    const u0 = ((i + 0.5) * 0.23) % 1
    const u1 = u0 + uSpan
    // Vertical grains stay roughly isotropic vs edge length
    const vSpan = Math.max(0.35, (yBevel - yBottom) / edgeLen)
    const a = pushVertex(p0.x, yBevel, p0.z, nnx, 0, nnz, u0, 0)
    const b = pushVertex(p1.x, yBevel, p1.z, nnx, 0, nnz, u1, 0)
    const c = pushVertex(p1.x, yBottom, p1.z, nnx, 0, nnz, u1, vSpan)
    const d = pushVertex(p0.x, yBottom, p0.z, nnx, 0, nnz, u0, vSpan)
    index.push(a, d, b, b, d, c)
  }
  const sideCount = index.length - sideStart

  // Bottom face (group 2)
  const botCenter = pushVertex(0, yBottom, 0, 0, -1, 0, 0.5, 0.5)
  const botRing: number[] = []
  for (let i = 0; i < 6; i++) {
    const { x, z } = corner(outerR, i)
    botRing.push(pushVertex(x, yBottom, z, 0, -1, 0, 0.5 + x * 0.5, 0.5 + z * 0.5))
  }
  for (let i = 0; i < 6; i++) {
    index.push(botCenter, botRing[(i + 1) % 6], botRing[i])
  }
  const bottomCount = index.length - sideStart - sideCount

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)

  geometry.addGroup(0, topCount, 0)
  geometry.addGroup(bevelStart, bevelCount, 1)
  geometry.addGroup(sideStart, sideCount + bottomCount, 2)

  geometry.computeBoundingSphere()
  return geometry
}

/**
 * Rotate only flat-top UVs about (0.5, 0.5) by `steps` × 60°.
 * Bevel/side strip UVs are left alone.
 */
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
    // Strictly upward normals = flat top only (bevels lean outward)
    if (normal.getY(i) < 0.95) continue
    const u = uv.getX(i) - 0.5
    const v = uv.getY(i) - 0.5
    uv.setXY(i, 0.5 + u * c - v * s, 0.5 + u * s + v * c)
  }
  uv.needsUpdate = true
  return geo
}
