import { ARENA_CONFIG } from '../../data'
import { inArena } from '../../rules'
import { worldToHex } from './hexMath'

export type TablePoint = { x: number; z: number }
export type TablePositions = Record<string, TablePoint>
export const BASE_DIAMETER = 1.1
const copy = (positions: TablePositions): TablePositions => Object.fromEntries(Object.entries(positions).map(([id, p]) => [id, { ...p }]))
const inside = (p: TablePoint) => Number.isFinite(p.x) && Number.isFinite(p.z) && Array.from({ length: 8 }, (_, i) => i * Math.PI / 4).every(angle => inArena(worldToHex(p.x + Math.cos(angle) * BASE_DIAMETER / 2, p.z + Math.sin(angle) * BASE_DIAMETER / 2, ARENA_CONFIG.hexSize)))

/** Small, deterministic disc solver. Substeps prevent fast pointer moves tunnelling through bases. */
export class TabletopMotion {
  positions: TablePositions
  private snapshot: TablePositions | null = null
  constructor(positions: TablePositions) { this.positions = copy(positions) }
  begin() { this.snapshot = copy(this.positions) }
  cancel() { if (this.snapshot) this.positions = this.snapshot; this.snapshot = null }
  finish() { this.snapshot = null; return copy(this.positions) }
  move(id: string, target: TablePoint) {
    const start = this.positions[id]
    if (!start || !inside(target)) return
    const distance = Math.hypot(target.x - start.x, target.z - start.z)
    const steps = Math.max(1, Math.ceil(distance / (BASE_DIAMETER / 5)))
    if (steps > 200) return
    for (let step = 1; step <= steps; step++) {
      const next = copy(this.positions)
      next[id] = step === steps ? { ...target } : { x: start.x + (target.x - start.x) * step / steps, z: start.z + (target.z - start.z) * step / steps }
      const ids = Object.keys(next)
      for (let pass = 0; pass < 16; pass++) {
        let touching = false
        for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
          const aid = ids[a], bid = ids[b], ap = next[aid], bp = next[bid]
          const dx = bp.x - ap.x, dz = bp.z - ap.z, d = Math.hypot(dx, dz)
          if (d >= BASE_DIAMETER - 0.00001) continue
          touching = true
          const nx = d > 0.00001 ? dx / d : 1, nz = d > 0.00001 ? dz / d : 0
          const overlap = BASE_DIAMETER - d + 0.00001
          const weightA = aid === id ? 0 : bid === id ? 1 : 0.5
          ap.x -= nx * overlap * weightA; ap.z -= nz * overlap * weightA
          bp.x += nx * overlap * (1 - weightA); bp.z += nz * overlap * (1 - weightA)
        }
        if (!touching) break
      }
      const valid = ids.every(a => inside(next[a])) && ids.every((a, i) => ids.slice(i + 1).every(b => Math.hypot(next[a].x - next[b].x, next[a].z - next[b].z) >= BASE_DIAMETER - 0.0001))
      if (!valid) break // Block against the edge; never leave overlapping bases.
      this.positions = next
    }
  }
}

