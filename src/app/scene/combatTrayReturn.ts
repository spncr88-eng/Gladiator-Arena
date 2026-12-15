import { COMBAT_TRAY_HOME_SECONDS, COMBAT_TRAY_SEPARATE_SECONDS, COMBAT_TRAY_TURN_SECONDS, COMBAT_TRAY_RETURN_PAUSE_SECONDS } from '../../data/combatTiming'
import { ARENA_WALL_TOP, ATTACK_TRAY_WALL_CLEARANCE, ATTACK_TRAY_FLIGHT_SECONDS,
  ATTACK_TRAY_TRAVEL_START, ATTACK_TRAY_LOW_DESCENT_START, attackTrayFlightFrame, type TrayFlightPose } from './attackTrayFlight'

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}
const turn = (from: number, to: number, t: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t

/** A rotated pair first clears the other tray's route at the same height. */
export function combatTrayHomeStart(yaw: number, alignmentYaw: number): number {
  const delta = Math.atan2(Math.sin(alignmentYaw - yaw), Math.cos(alignmentYaw - yaw))
  return COMBAT_TRAY_SEPARATE_SECONDS + COMBAT_TRAY_RETURN_PAUSE_SECONDS + Math.abs(delta) / Math.PI * COMBAT_TRAY_TURN_SECONDS
}

/** Original flight clock, shared by the motion and its saved sound cues. */
export function combatTrayHomeFlightTime(yaw: number, alignmentYaw: number, elapsed: number): number {
  return elapsed - combatTrayHomeStart(yaw, alignmentYaw) + ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS
}

/** Back away, pause briefly, then fly home at hover height and lower onto the board. */
export function combatTrayReturnFrame(from: TrayFlightPose, home: TrayFlightPose, side: number,
  alignmentYaw: number, width: number, depth: number, elapsed: number, tileY: number): TrayFlightPose {
  const centerX = from.x - Math.sin(from.yaw) * side * depth / 2
  const centerZ = from.z - Math.cos(from.yaw) * side * depth / 2
  // Circumscribed circles cover every corner throughout either tray's turn.
  const safeRadius = Math.hypot(width, depth) / 2 + 0.15
  const separate = smooth(elapsed / COMBAT_TRAY_SEPARATE_SECONDS)
  const radius = depth / 2 + (safeRadius - depth / 2) * separate
  const departing = Math.max(0, elapsed - COMBAT_TRAY_SEPARATE_SECONDS - COMBAT_TRAY_RETURN_PAUSE_SECONDS)
  // Only a rotated pair needs to arc back onto its own sides. An aligned pair
  // starts flying home after the pause, turning as it travels.
  const alignSeconds = combatTrayHomeStart(from.yaw, alignmentYaw) - COMBAT_TRAY_SEPARATE_SECONDS - COMBAT_TRAY_RETURN_PAUSE_SECONDS
  const turning = alignSeconds > 0 ? smooth(departing / alignSeconds) : 1
  // Restore the board-facing sides before flying home, even if players rotated
  // the connected pair. Both centers orbit together and retain their clearance.
  const axis = turn(from.yaw, alignmentYaw, turning)
  const cleared: TrayFlightPose = {
    x: centerX + Math.sin(axis) * side * radius,
    z: centerZ + Math.cos(axis) * side * radius,
    bodyY: from.bodyY,
    yaw: from.yaw,
  }
  if (departing <= 0) return cleared
  const flightTime = combatTrayHomeFlightTime(from.yaw, alignmentYaw, elapsed)
  const flight = flightTime / ATTACK_TRAY_FLIGHT_SECONDS
  const frame = attackTrayFlightFrame(cleared, home, flight, tileY)
  const settle = smooth((flight - ATTACK_TRAY_LOW_DESCENT_START) / (1 - ATTACK_TRAY_LOW_DESCENT_START))
  const cruise = Math.max(from.bodyY, ARENA_WALL_TOP + ATTACK_TRAY_WALL_CLEARANCE - tileY)
  return {
    ...frame,
    bodyY: cruise + (home.bodyY - cruise) * settle,
    yaw: turn(from.yaw, home.yaw, smooth(Math.max(0, departing - alignSeconds) / COMBAT_TRAY_HOME_SECONDS)),
  }
}
