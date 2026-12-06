import type { HexCoord } from '../../data'
import { hexKey, hexNeighbors } from '../../rules'
import { hexToWorld } from './hexMath'

export type Xz = { x: number; z: number }

/**
 * Flat-top corners matching beveledHexGeometry (i=0 east, CCW).
 * Perimeter outlines must use scale=1 so adjacent hexes share exact vertices;
 * inset scales break welding and shatter the boundary into tiny loops.
 */
export function flatTopCorners(
  hex: HexCoord,
  size: number,
  scale = 1,
): Xz[] {
  const [cx, , cz] = hexToWorld(hex, size)
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3
    return { x: cx + size * scale * Math.cos(a), z: cz - size * scale * Math.sin(a) }
  })
}

/**
 * Boundary edges of a hex set.
 * Edge i (corner i → i+1) faces neighbor dirs[(i+1)%6] for this corner convention.
 */
export function perimeterEdges(
  hexes: readonly HexCoord[],
  size: number,
): { a: Xz; b: Xz }[] {
  const set = new Set(hexes.map(hexKey))
  const edges: { a: Xz; b: Xz }[] = []
  for (const hex of hexes) {
    const corners = flatTopCorners(hex, size, 1)
    const neighbors = hexNeighbors(hex)
    for (let i = 0; i < 6; i++) {
      const neighbor = neighbors[(i + 1) % 6]!
      if (set.has(hexKey(neighbor))) continue
      edges.push({ a: corners[i]!, b: corners[(i + 1) % 6]! })
    }
  }
  return edges
}

function pointKey(p: Xz, eps = 1e-9): string {
  return `${Math.round(p.x / eps) * eps},${Math.round(p.z / eps) * eps}`
}

/** Stitch unordered perimeter edges into closed loops (XZ). Requires scale=1 corners. */
export function perimeterLoops(
  hexes: readonly HexCoord[],
  size: number,
): Xz[][] {
  const edges = perimeterEdges(hexes, size)
  if (!edges.length) return []

  type Link = { to: Xz; used: boolean }
  const adj = new Map<string, Link[]>()
  const add = (from: Xz, to: Xz) => {
    const key = pointKey(from)
    const list = adj.get(key) ?? []
    list.push({ to, used: false })
    adj.set(key, list)
  }
  for (const { a, b } of edges) {
    add(a, b)
    add(b, a)
  }

  const loops: Xz[][] = []
  for (const { a, b } of edges) {
    const startLinks = adj.get(pointKey(a))
    const start = startLinks?.find((l) => !l.used && pointKey(l.to) === pointKey(b))
    if (!start) continue
    start.used = true
    const reverse = adj.get(pointKey(b))?.find(
      (l) => !l.used && pointKey(l.to) === pointKey(a),
    )
    if (reverse) reverse.used = true

    const loop: Xz[] = [a, b]
    let current = b
    const origin = pointKey(a)
    for (let guard = 0; guard < edges.length + 2; guard++) {
      if (pointKey(current) === origin) break
      const links = adj.get(pointKey(current)) ?? []
      const next = links.find((l) => !l.used)
      if (!next) break
      next.used = true
      const back = adj.get(pointKey(next.to))?.find(
        (l) => !l.used && pointKey(l.to) === pointKey(current),
      )
      if (back) back.used = true
      current = next.to
      if (pointKey(current) === origin) break
      loop.push(current)
    }
    if (loop.length >= 3) loops.push(loop)
  }
  return loops
}

/** Closed polyline points for drei Line: [...loop, first]. */
export function outlinePolylines(
  hexes: readonly HexCoord[],
  size: number,
  y: number,
): [number, number, number][][] {
  return perimeterLoops(hexes, size).map((loop) => {
    const pts = loop.map((p) => [p.x, y, p.z] as [number, number, number])
    if (pts.length) pts.push(pts[0]!)
    return pts
  })
}

/** Thin ribbon quads along each perimeter edge (Y-up). Prefer outlinePolylines + Line for clean strokes. */
export function buildPerimeterRibbonGeometry(
  loops: Xz[][],
  y: number,
  halfWidth: number,
): { positions: Float32Array; indices: Uint32Array } {
  const positions: number[] = []
  const indices: number[] = []
  let base = 0
  for (const loop of loops) {
    const n = loop.length
    for (let i = 0; i < n; i++) {
      const a = loop[i]!
      const b = loop[(i + 1) % n]!
      const dx = b.x - a.x
      const dz = b.z - a.z
      const len = Math.hypot(dx, dz) || 1
      const nx = (-dz / len) * halfWidth
      const nz = (dx / len) * halfWidth
      positions.push(
        a.x + nx, y, a.z + nz,
        a.x - nx, y, a.z - nz,
        b.x + nx, y, b.z + nz,
        b.x - nx, y, b.z - nz,
      )
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
      base += 4
    }
  }
  return {
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
  }
}
