import { trayGlidePoint, type TrayGlidePlan } from '../data/trayGlideMotion'
import { LINKED_TRAY_POSITION_LIMIT as limit } from '../data/tabletopDimensions'

export type CombatTrayPose = { x: number; z: number; yaw: number }
export type LinkedTrayPlace = CombatTrayPose & { lowered?: boolean; approachDelayMs?: number }

export function linkedTrayPlace(pose: CombatTrayPose, lowered: boolean): LinkedTrayPlace {
  return { ...clampCombatTrayPose(pose), ...(lowered ? { lowered: true } : {}) }
}

export function linkedTrayPairKey(state: { gladiators: readonly { id: string; team: string }[] }, attackerId: string, defenderId: string): string {
  return [attackerId, defenderId].map(id => state.gladiators.find(g => g.id === id)?.team ?? id).sort().join(':')
}

export function clampCombatTrayPose(pose: CombatTrayPose): CombatTrayPose {
  return { x: Math.max(-limit, Math.min(limit, pose.x)), z: Math.max(-limit, Math.min(limit, pose.z)), yaw: pose.yaw }
}

/** All clients sample one center; the two trays retain their touching edges. */
export function combatTrayPoseAt(motion: { pose: CombatTrayPose; glide?: TrayGlidePlan }, now: number): CombatTrayPose {
  if (!motion.glide) return motion.pose
  const plan = motion.glide, point = trayGlidePoint(plan, now / 1000)
  // Stop the whole pair at the first boundary, rather than sliding along it.
  const dx = point.x - plan.originX, dz = point.z - plan.originZ
  const edgeFraction = (origin: number, delta: number) => delta === 0 ? 1 : ((delta > 0 ? limit : -limit) - origin) / delta
  const fraction = Math.max(0, Math.min(1, edgeFraction(plan.originX, dx), edgeFraction(plan.originZ, dz)))
  return clampCombatTrayPose({ x: plan.originX + dx * fraction, z: plan.originZ + dz * fraction, yaw: motion.pose.yaw })
}

/** Bound client tuning and use the authoritative release time and position. */
export function acceptCombatTrayGlide(plan: TrayGlidePlan | null, pose: CombatTrayPose, now: number): TrayGlidePlan | undefined {
  if (!plan || ![plan.dirX, plan.dirZ, plan.distance, plan.duration, plan.exponent].every(Number.isFinite)) return undefined
  const length = Math.hypot(plan.dirX, plan.dirZ)
  if (!length || plan.distance <= 0 || plan.duration <= 0) return undefined
  return { originX: pose.x, originZ: pose.z, dirX: plan.dirX / length, dirZ: plan.dirZ / length,
    distance: Math.min(256, plan.distance), duration: Math.min(4, plan.duration),
    exponent: Math.max(1, Math.min(2.5, plan.exponent)), startedAt: now / 1000 }
}
