import { TABLE } from './TableSurface'

export type TablePoint = { x: number; z: number }
export type TablePositions = Record<string, TablePoint>
export const BASE_DIAMETER = 0.8
// Resting bases accept only a small fraction of an incoming push.
export const RESTING_PUSH_SHARE = 0.05
const copy = (positions: TablePositions): TablePositions => Object.fromEntries(Object.entries(positions).map(([id, p]) => [id, { ...p }]))

/** Confine free drag to the wooden table — arena hexes are not a hard wall. */
export function onTable(p: TablePoint, radius: number): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return false
  const halfW = TABLE.width / 2 - radius
  const halfD = TABLE.depth / 2 - radius
  return Math.abs(p.x) <= halfW && Math.abs(p.z) <= halfD
}

/** Small, deterministic disc solver. Substeps prevent fast pointer moves tunnelling through bases. */
export class TabletopMotion {
  positions: TablePositions
  private lastTarget: { id: string; point: TablePoint } | null = null
  private snapshot: TablePositions | null = null
  private radii: Record<string, number>
  constructor(positions: TablePositions, radii: Record<string, number> = {}) { this.positions = copy(positions); this.radii = { ...radii } }
  radius(id: string) { return this.radii[id] ?? BASE_DIAMETER / 2 }
  begin() { this.lastTarget = null; this.snapshot = copy(this.positions) }
  cancel() { if (this.snapshot) this.positions = this.snapshot; this.snapshot = null; this.lastTarget = null }
  finish() { this.lastTarget = null; this.snapshot = null; return copy(this.positions) }
  move(id: string, target: TablePoint) {
    const start = this.positions[id]
    if (!start || !onTable(target, this.radius(id))) return
    if (this.lastTarget?.id === id && this.lastTarget.point.x === target.x && this.lastTarget.point.z === target.z) return
    const distance = Math.hypot(target.x - start.x, target.z - start.z)
    const steps = Math.max(1, Math.ceil(distance / (this.radius(id) * 0.4)))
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
          const separation = this.radius(aid) + this.radius(bid)
          const dx = bp.x - ap.x, dz = bp.z - ap.z, d = Math.hypot(dx, dz)
          if (d >= separation - 0.00001) continue
          touching = true
          const nx = d > 0.00001 ? dx / d : 1, nz = d > 0.00001 ? dz / d : 0
          const overlap = separation - d + 0.00001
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
      const valid = ids.every(a => onTable(next[a], this.radius(a))) && ids.every((a, i) => ids.slice(i + 1).every(b => Math.hypot(next[a].x - next[b].x, next[a].z - next[b].z) >= this.radius(a) + this.radius(b) - 0.0001))
      if (!valid) break // Block against the table rim; never leave overlapping bases.
      this.positions = next
    }
  }
}
