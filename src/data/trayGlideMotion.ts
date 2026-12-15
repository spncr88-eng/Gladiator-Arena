/** Serializable coast shared by local trays and synchronized combat trays. Times are seconds. */
export type TrayGlidePlan = {
  originX: number
  originZ: number
  dirX: number
  dirZ: number
  distance: number
  duration: number
  startedAt: number
  /** Velocity decay power used to spread `distance` across `duration`. */
  exponent: number
}

/** Fraction of coast distance covered; 2 is cubic, 1.5 hybrid, 1 constant deceleration. */
export function glideDecelProgress(u: number, exponent: number): number {
  const t = Math.min(1, Math.max(0, u))
  return 1 - (1 - t) ** (exponent + 1)
}

/** Where the coast is at `now`. Done means it has settled. */
export function trayGlidePoint(plan: TrayGlidePlan, now: number): { x: number; z: number; done: boolean } {
  const u = plan.duration <= 0 ? 1 : Math.min(1, Math.max(0, (now - plan.startedAt) / plan.duration))
  const eased = glideDecelProgress(u, plan.exponent)
  return {
    x: plan.originX + plan.dirX * plan.distance * eased,
    z: plan.originZ + plan.dirZ * plan.distance * eased,
    done: u >= 1,
  }
}
