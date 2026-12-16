import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexToWorld } from './hexMath'

export type MovementPathStyle = 'classic' | 'sweeping'
export type PathPoint = { x: number; z: number }
export type PathSample = PathPoint & { distance: number }
export type MovementPathGeometry = { samples: PathSample[]; markers: number[]; length: number }

export const mixPathPoint = (a: PathPoint, b: PathPoint, t: number): PathPoint => ({
  x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t,
})

/**
 * Classic preserves the original 16-sample, small-corner geometry exactly.
 * Sweeping joins wide curves at shared hex-edge midpoints. The control triangle
 * stays inside its own convex hex, so intermediate centers may be missed without
 * skipping a selected hex or cutting through an unrelated one.
 */
export function movementPathGeometry(path: readonly HexCoord[], style: MovementPathStyle,
  classicRadius: number, sweepingRadius: number): MovementPathGeometry {
  const points = path.map(hex => { const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize); return { x, z } })
  const samples: PathSample[] = [{ ...points[0]!, distance: 0 }]
  const markers = [0]
  const add = (point: PathPoint) => {
    const last = samples[samples.length - 1]!
    samples.push({ ...point, distance: last.distance + Math.hypot(point.x - last.x, point.z - last.z) })
  }
  const radius = style === 'classic'
    ? Math.min(0.24, Math.max(0, classicRadius))
    : Math.min(0.5, Math.max(0, sweepingRadius))
  const subdivisions = style === 'classic' ? 16 : 32
  for (let i = 1; i < points.length - 1; i++) {
    const center = points[i]!
    const entry = mixPathPoint(center, points[i - 1]!, radius)
    const exit = mixPathPoint(center, points[i + 1]!, radius)
    add(entry)
    for (let step = 1; step <= subdivisions; step++) {
      const t = step / subdivisions
      add(mixPathPoint(mixPathPoint(entry, center, t), mixPathPoint(center, exit, t), t))
      if (step === subdivisions / 2) markers.push(samples[samples.length - 1]!.distance)
    }
  }
  add(points[points.length - 1]!)
  const length = samples[samples.length - 1]!.distance
  markers.push(length)
  return { samples, markers, length }
}
