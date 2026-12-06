import { ARENA_CONFIG } from '../../data'
import { inArena } from '../../rules'
import { worldToHex } from './hexMath'

export type TablePoint = { x: number; z: number }
export type TablePositions = Record<string, TablePoint>
export const BASE_DIAMETER = 1.1
// Resting bases accept only a small fraction of an incoming push.
export const RESTING_PUSH_SHARE = 0.05
const copy = (positions: TablePositions): TablePositions => Object.fromEntries(Object.entries(positions).map(([id, p]) => [id, { ...p }]))
const inside = (p: TablePoint) => Number.isFinite(p.x) && Number.isFinite(p.z) && Array.from({ length: 8 }, (_, i) => i * Math.PI / 4).every(angle => inArena(worldToHex(p.x + Math.cos(angle) * BASE_DIAMETER / 2, p.z + Math.sin(angle) * BASE_DIAMETER / 2, ARENA_CONFIG.hexSize)))

/** Small, deterministic disc solver. Substeps prevent fast pointer moves tunnelling through bases. */
export class TabletopMotion {
  positions: TablePositions
  private lastTarget: { id: string; point: TablePoint } | null = null
  private snapshot: TablePositions | null = null
  constructor(positions: TablePositions) { this.positions = copy(positions) }
  begin() { this.lastTarget = null; this.snapshot = copy(this.positions) }
  cancel() { if (this.snapshot) this.positions = this.snapshot; this.snapshot = null; this.lastTarget = null }
  finish() { this.lastTarget = null; this.snapshot = null; return copy(this.positions) }
  move(id: string, target: TablePoint) {
    const start = this.positions[id]
    if (!start || !inside(target)) return
    const distance = Math.hypot(target.x - start.x, target.z - start.z)
    const steps = Math.max(1, Math.ceil(distance / (BASE_DIAMETER / 5)))
    if (steps > 200) return
    // Limit pushing by new pointer travel, so a held cursor or repeated drop cannot cause creep.
    const previousTarget = this.lastTarget?.id === id ? this.lastTarget.point : start
    let pushBudget = Math.hypot(target.x - previousTarget.x, target.z - previousTarget.z) * RESTING_PUSH_SHARE
    this.lastTarget = { id, point: { ...target } }
    const stepX = (target.x - start.x) / steps, stepZ = (target.z - start.z) / steps
    let resisted = false
    for (let step = 1; step <= steps; step++) {
      const next = copy(this.positions)
      // After contact, advance from the constrained position instead of skipping past the blocker.
      next[id] = step === steps && !resisted ? { ...target } : { x: this.positions[id].x + stepX, z: this.positions[id].z + stepZ }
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
          let weightA = 0.5
          if (aid === id || bid === id) {
            resisted = true
            const nudge = Math.min(overlap * RESTING_PUSH_SHARE, pushBudget)
            pushBudget -= nudge
            weightA = aid === id ? 1 - nudge / overlap : nudge / overlap
          }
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

