import { clampCombatTrayPose, type CombatTrayPose } from '../../rules/combatTrayGlide'
import { planFloatingRelease, TRAY_GESTURE_MEMORY, type GlideSample, type TrayMomentumTuning } from './trayGlide'

export type CombatTrayDrag = {
  pointerId: number
  point: { x: number; z: number }
  origin: CombatTrayPose
  pose: CombatTrayPose
  samples: GlideSample[]
}

export function startCombatTrayDrag(pointerId: number, point: { x: number; z: number }, pose: CombatTrayPose, now: number): CombatTrayDrag {
  return { pointerId, point, origin: pose, pose, samples: [{ ...pose, time: now }] }
}

export function moveCombatTrayDrag(drag: CombatTrayDrag, point: { x: number; z: number }, now: number): CombatTrayPose {
  drag.pose = clampCombatTrayPose({ ...drag.origin,
    x: drag.origin.x + point.x - drag.point.x, z: drag.origin.z + point.z - drag.point.z })
  drag.samples = [...drag.samples.filter(sample => now - sample.time <= TRAY_GESTURE_MEMORY), { ...drag.pose, time: now }]
  return drag.pose
}

export function releaseCombatTrayDrag(drag: CombatTrayDrag, floating: boolean, tuning: TrayMomentumTuning, now: number, alignmentYaw: number) {
  const plan = floating ? planFloatingRelease(drag.samples, drag.pose, tuning, now, alignmentYaw + drag.pose.yaw) : null
  // A little more pushable than half strength, with the same gentle slowdown.
  return plan ? { ...plan, distance: plan.distance * .6 } : null
}
