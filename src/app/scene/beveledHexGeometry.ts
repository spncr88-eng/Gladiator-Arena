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

  // Rounded three-strip arris, within the original top and outer radii.
  // A single world-space texel density continues from bevel onto the side.
  const textureSize = 0.6 * cellRadius
  const bevelSegments = 3
  const edgePhase = (i: number) => ({ u: i * 0.213, v: 0.13 + (i % 3) * 0.09 })
  const profile = Array.from({ length: bevelSegments + 1 }, (_, j) => {
    const angle = (j / bevelSegments) * Math.PI / 2
    return { r: topR + (outerR - topR) * Math.sin(angle), y: yTop - (yTop - yBevel) * (1 - Math.cos(angle)) }
  })
  const distances = [0]
  for (let j = 1; j < profile.length; j++) {
    distances[j] = distances[j - 1] + Math.hypot(profile[j].r - profile[j - 1].r, profile[j].y - profile[j - 1].y)
  }
  const addStrip = (i: number, upperR: number, upperY: number, lowerR: number, lowerY: number, v0: number, v1: number) => {
    const p0 = corner(upperR, i)
    const p1 = corner(upperR, (i + 1) % 6)
    const p2 = corner(lowerR, (i + 1) % 6)
    const p3 = corner(lowerR, i)
    const normal = new THREE.Vector3(p3.x - p0.x, lowerY - upperY, p3.z - p0.z)
      .cross(new THREE.Vector3(p1.x - p0.x, 0, p1.z - p0.z)).normalize()
    const { u } = edgePhase(i)
    const span = edgeLen / textureSize
    const a = pushVertex(p0.x, upperY, p0.z, normal.x, normal.y, normal.z, u, v0)
    const b = pushVertex(p1.x, upperY, p1.z, normal.x, normal.y, normal.z, u + span, v0)
    const c = pushVertex(p2.x, lowerY, p2.z, normal.x, normal.y, normal.z, u + span, v1)
    const d = pushVertex(p3.x, lowerY, p3.z, normal.x, normal.y, normal.z, u, v1)
    index.push(a, d, b, b, d, c)
  }
  const bevelStart = index.length
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < bevelSegments; j++) {
      addStrip(i, profile[j].r, profile[j].y, profile[j + 1].r, profile[j + 1].y,
        edgePhase(i).v + distances[j] / textureSize,
        edgePhase(i).v + distances[j + 1] / textureSize)
    }
  }
  const bevelCount = index.length - bevelStart

  const sideStart = index.length
  for (let i = 0; i < 6; i++) {
    const v = edgePhase(i).v + distances[bevelSegments] / textureSize
    addStrip(i, outerR, yBevel, outerR, yBottom, v, v + (yBevel - yBottom) / textureSize)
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
  const topGroup = geo.groups.find((group) => group.materialIndex === 0)!
  const topVertices = new Set<number>()
  for (let i = topGroup.start; i < topGroup.start + topGroup.count; i++) {
    topVertices.add(geo.index!.getX(i))
  }
  const angle = ((steps % 6) * Math.PI) / 3
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  // Material membership is reliable even for almost-horizontal rounded bevels.
  for (const i of topVertices) {
    const u = uv.getX(i) - 0.5
    const v = uv.getY(i) - 0.5
    uv.setXY(i, 0.5 + u * c - v * s, 0.5 + u * s + v * c)
  }
  uv.needsUpdate = true
  return geo
}
