import { ATTACK_TRAY_FLOAT_HEIGHT, ATTACK_TRAY_SCALE } from './attackTrayHover'
import { DEFAULT_FLOATING_TRAY } from '../dice/floatingTray'
import { playerTableTrayParams, playerTableTrayPlaces } from './playerTableTrayLayout'

/** Roman parapet crown, world Y. Matches the exported wall mesh. */
export const ARENA_WALL_TOP = 0.94

/** Outer reach of the parapet. The wall mesh stays inside radius * 2.2. */
export const ARENA_WALL_OUTER = 8.8

/** How far the tray body must sit above the parapet while it can still meet it. */
export const ATTACK_TRAY_WALL_CLEARANCE = 0.62

/** Half of the tray's long side, so the rim clears the wall, not only the center. */
export const ATTACK_TRAY_REACH =
  (DEFAULT_FLOATING_TRAY.width * ATTACK_TRAY_SCALE) / 2

export const ATTACK_TRAY_FLIGHT_SECONDS = 1.6

/** Share of the flight spent rising in place before the tray slides inward. */
export const ATTACK_TRAY_TRAVEL_START = 0.36
export const ATTACK_TRAY_TRAVEL_DURATION = 0.46

/** A short catch, then a firm draw into the shared seam at the end of arrival. */
export const COMBAT_TRAY_LOCK_START = 0.86
export const COMBAT_TRAY_LOCK_END = 0.94
const COMBAT_TRAY_LOCK_GAP = 0.18

/** Share of a low flight spent before the tray starts down onto the board. */
export const ATTACK_TRAY_LOW_DESCENT_START = 0.84

export type TrayFlightPose = {
  x: number
  z: number
  /** Height of the tray bottom above the arena tile surface. */
  bodyY: number
  yaw: number
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t))
}

function smooth(t: number): number {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpAngle(from: number, to: number, t: number): number {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + delta * t
}

/** The board tray for this seat, in attack-tray coordinates. Other teams have no board. */
export function homeTrayFlightPose(team: string, tileY: number): TrayFlightPose | null {
  const place = playerTableTrayPlaces().find((seat) => seat.player === team)
  if (!place) return null
  const float = playerTableTrayParams(place.player).floatHeight ?? 0
  return {
    x: place.x,
    z: place.z,
    bodyY: place.y + float - tileY,
    yaw: place.yaw,
  }
}

/**
 * Lift in place until the tray is above the walls, carry it across at that
 * height, then set down. A low landing uses the same crossing and the same
 * late drop whether the tray started on the stone or already in the air.
 */
export function attackTrayFlightFrame(
  from: TrayFlightPose,
  to: TrayFlightPose,
  t: number,
  tileY: number,
): TrayFlightPose {
  const elapsed = clamp01(t)
  const rise = smooth(elapsed / ATTACK_TRAY_TRAVEL_START)
  const travel = smooth((elapsed - ATTACK_TRAY_TRAVEL_START) / ATTACK_TRAY_TRAVEL_DURATION)
  const floorY = ARENA_WALL_TOP + ATTACK_TRAY_WALL_CLEARANCE - tileY
  // A low landing waits until the tray is past the parapet, then sets down.
  const settle = to.bodyY < floorY
    ? smooth((elapsed - ATTACK_TRAY_LOW_DESCENT_START) / 0.16)
    : smooth((elapsed - 0.7) / 0.3)
  const cruise = Math.max(to.bodyY + 0.32, floorY)
  const lifted = lerp(from.bodyY, cruise, rise)
  return {
    x: lerp(from.x, to.x, travel),
    z: lerp(from.z, to.z, travel),
    bodyY: lerp(lifted, to.bodyY, settle),
    yaw: lerpAngle(from.yaw, to.yaw, smooth(elapsed)),
  }
}

/** Approach level and square, catch just apart, then draw firmly into the lock. */
export function combatTrayArrivalFrame(
  from: TrayFlightPose,
  to: TrayFlightPose,
  t: number,
  tileY: number,
  side: number,
): TrayFlightPose {
  const alignedAt = ATTACK_TRAY_TRAVEL_START + ATTACK_TRAY_TRAVEL_DURATION / 2
  const gapX = Math.sin(to.yaw) * side * COMBAT_TRAY_LOCK_GAP
  const gapZ = Math.cos(to.yaw) * side * COMBAT_TRAY_LOCK_GAP
  const staged = { ...to, x: to.x + gapX, z: to.z + gapZ }
  const approach = attackTrayFlightFrame(from, staged, t, tileY)
  const lock = clamp01((t - COMBAT_TRAY_LOCK_START) / (COMBAT_TRAY_LOCK_END - COMBAT_TRAY_LOCK_START))
  // Accelerate into a firm stop without bouncing or overlapping the other tray.
  const draw = lock * lock
  return {
    ...approach,
    x: approach.x - gapX * draw,
    z: approach.z - gapZ * draw,
    bodyY: lerp(from.bodyY, to.bodyY, smooth(t / ATTACK_TRAY_TRAVEL_START)),
    yaw: lerpAngle(from.yaw, to.yaw, smooth(t / alignedAt)),
  }
}

/** True when any part of the tray that can meet the parapet is above it. */
export function flightClearsWalls(pose: TrayFlightPose, tileY: number): boolean {
  const radius = Math.hypot(pose.x, pose.z)
  if (radius > ARENA_WALL_OUTER + ATTACK_TRAY_REACH) return true
  return tileY + pose.bodyY >= ARENA_WALL_TOP + ATTACK_TRAY_WALL_CLEARANCE - 1e-6
}

export function attackArrivalPose(
  place: { x: number; z: number; yaw: number },
): TrayFlightPose {
  return {
    x: place.x,
    z: place.z,
    bodyY: ATTACK_TRAY_FLOAT_HEIGHT,
    yaw: place.yaw,
  }
}
