import { ARENA_CONFIG } from '../../data'
import { hexesInRadius, hexToWorld } from './hexMath'
import { TILE_METRICS } from './beveledHexGeometry'

const centers = hexesInRadius(ARENA_CONFIG.radius).map((hex) => hexToWorld(hex, 1))
const TAU = 2 * Math.PI
const WALL_RADIUS = Math.max(...centers.flatMap(([x, , z]) => Array.from({ length: 6 }, (_, k) =>
  Math.hypot(x + TILE_METRICS.outerScale * Math.cos(k * Math.PI / 3), z + TILE_METRICS.outerScale * Math.sin(k * Math.PI / 3)),
))) + 0.16
const WALL_HEIGHT = 0.94

/** Cut away only upper wall sections crossing a sightline to a playable tile.
 * This changes presentation, never target eligibility or the underlying board.
 */
export function obscuringWallSections(camera: { x: number; y: number; z: number }): Set<number> {
  const hidden = new Set<number>()
  const cx = camera.x / ARENA_CONFIG.hexSize
  const cy = camera.y / ARENA_CONFIG.hexSize
  const cz = camera.z / ARENA_CONFIG.hexSize
  if (Math.hypot(cx, cz) <= WALL_RADIUS) return hidden
  for (const [x, , z] of centers) {
    const dx = cx - x, dz = cz - z
    const a = dx * dx + dz * dz
    const b = 2 * (x * dx + z * dz)
    const c = x * x + z * z - WALL_RADIUS * WALL_RADIUS
    const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a)
    const y = TILE_METRICS.heightScale + t * (cy - TILE_METRICS.heightScale)
    if (t >= 1 || y > WALL_HEIGHT + 0.08) continue
    // Blender XY exports to game X,-Z. Sections start half a bay before zero.
    const angle = (Math.atan2(-(z + t * dz), x + t * dx) + TAU) % TAU
    for (const margin of [-0.035, 0.035]) {
      hidden.add(Math.floor(((angle + Math.PI / 16 + margin + TAU) % TAU) / (Math.PI / 4)))
    }
  }
  return hidden
}
