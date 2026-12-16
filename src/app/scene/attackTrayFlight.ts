import { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START, ATTACK_TRAY_LOW_DESCENT_START,
  COMBAT_TRAY_HOME_CROSSING_SECONDS, COMBAT_TRAY_LANDING_MS, COMBAT_TRAY_PASS_EXTRA_SECONDS,
  COMBAT_TRAY_SEPARATE_SECONDS, COMBAT_TRAY_STEER_START_SECONDS } from '../../data/combatTiming'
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

export { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START, ATTACK_TRAY_LOW_DESCENT_START } from '../../data/combatTiming'
export const ATTACK_TRAY_TRAVEL_DURATION = 0.46

/** A short catch, then a firm draw into the shared seam at the end of arrival. */
export const COMBAT_TRAY_LOCK_START = 0.86
export const COMBAT_TRAY_LOCK_END = 0.94
const COMBAT_TRAY_LOCK_GAP = 0.18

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

/** Zero for clear approaches, one when the home positions are completely reversed. */
export function trayPassStrength(yaw: number, homeAxis: number): number {
  // Leave a small margin around perpendicular approaches for the tray rims.
  return Math.max(0, (0.1 - Math.cos(homeAxis - yaw)) / 1.1)
}

/** Shared cubic bend relative to the direct path. Progress runs from board (0) to arena (1). */
export function trayPassOffset(yaw: number, homeAxis: number, side: number, progress: number, strength: number) {
  // Choose the nearer passing side. Resolve exact head-on ties the same way for both trays.
  const direction = Math.sin(homeAxis - yaw) < -1e-9 ? -1 : 1
  const arc = side * strength * 4 * progress * (1 - progress)
  // At full reversal each tray swings four units wide. Bias the curve toward
  // the far side of the seam so the rims clear before the final draw inward.
  const across = 4 * direction * strength * arc
  const along = 5.5 * progress * arc
  return {
    x: Math.cos(yaw) * across + Math.sin(yaw) * along,
    z: -Math.sin(yaw) * across + Math.cos(yaw) * along,
  }
}

/** Spread the extra time across the curve instead of spinning before the flight. */
export function combatTrayHomeTiming(yaw: number, homeAxis: number) {
  const strength = trayPassStrength(yaw, homeAxis)
  const extra = strength * COMBAT_TRAY_PASS_EXTRA_SECONDS
  const duration = ATTACK_TRAY_TRAVEL_DURATION * ATTACK_TRAY_FLIGHT_SECONDS + extra
  const peak = COMBAT_TRAY_STEER_START_SECONDS + duration * (0.5 + 0.1 * strength)
  const landing = COMBAT_TRAY_STEER_START_SECONDS + COMBAT_TRAY_HOME_CROSSING_SECONDS + extra
  const turnSeconds = (1 - ATTACK_TRAY_TRAVEL_START) * ATTACK_TRAY_FLIGHT_SECONDS + extra
  return { strength, duration, turnSeconds, peak, landing, unload: landing + COMBAT_TRAY_LANDING_MS / 1000 }
}

// Ease into the flight clock over 200 ms. The integrated smoothstep joins the
// original clock with continuous velocity and acceleration, before peak speed.
const STEER_RAMP = 0.1
function launchTime(seconds: number): number {
  const ramp = STEER_RAMP
  if (seconds <= -ramp) return 0
  if (seconds >= ramp) return seconds
  const t = (seconds + ramp) / (2 * ramp)
  return ramp * t ** 3 * (2 - t)
}

/** Shared horizontal path and rotation, measured in seconds from separation. */
export function combatTrayPathFrame(from: TrayFlightPose, home: TrayFlightPose, side: number,
  homeAxis: number, width: number, depth: number, elapsed: number): TrayFlightPose {
  // Release straight out from the seam until the rims have clearance to turn.
  const safeRadius = Math.hypot(width, depth) / 2 + 0.15
  const release = side * (safeRadius - depth / 2) * smooth(elapsed / COMBAT_TRAY_SEPARATE_SECONDS)
  const cleared = {
    ...from,
    x: from.x + Math.sin(from.yaw) * release,
    z: from.z + Math.cos(from.yaw) * release,
  }
  const { strength, duration, turnSeconds } = combatTrayHomeTiming(from.yaw, homeAxis)
  const travelSeconds = launchTime(elapsed - COMBAT_TRAY_STEER_START_SECONDS)
  if (travelSeconds <= 0) return cleared
  const progress = travelSeconds / duration
  const travel = smooth(progress)
  const bend = trayPassOffset(from.yaw, homeAxis, side, 1 - travel, strength)
  return {
    x: lerp(cleared.x, home.x, travel) + bend.x,
    z: lerp(cleared.z, home.z, travel) + bend.z,
    yaw: lerpAngle(from.yaw, home.yaw, smooth(travelSeconds / turnSeconds)),
    bodyY: from.bodyY,
  }
}

const DIRECT_LOCK_AT = COMBAT_TRAY_LOCK_END * ATTACK_TRAY_FLIGHT_SECONDS
const CATCH_SECONDS = (COMBAT_TRAY_LOCK_START - ATTACK_TRAY_TRAVEL_START - ATTACK_TRAY_TRAVEL_DURATION) * ATTACK_TRAY_FLIGHT_SECONDS
const LOCK_SECONDS = (COMBAT_TRAY_LOCK_END - COMBAT_TRAY_LOCK_START) * ATTACK_TRAY_FLIGHT_SECONDS

/** Contact and sound times are in seconds from takeoff. */
export function trayApproachTiming(yaw: number, homeAxis: number) {
  const back = combatTrayHomeTiming(yaw, homeAxis)
  if (back.strength > 0) {
    // Begin at the end of the homeward turn, including its last few degrees over the board.
    const reverseSeconds = COMBAT_TRAY_STEER_START_SECONDS + back.turnSeconds
    const lockAt = reverseSeconds + CATCH_SECONDS
    const approachDelayMs = Math.round((lockAt - DIRECT_LOCK_AT) * 1000)
    return { seconds: lockAt, reverseSeconds, lockAt, approachDelayMs, peak: reverseSeconds - back.peak, strength: back.strength }
  }
  const peak = ATTACK_TRAY_TRAVEL_START + ATTACK_TRAY_TRAVEL_DURATION / 2
  return { seconds: ATTACK_TRAY_FLIGHT_SECONDS, reverseSeconds: 0, lockAt: DIRECT_LOCK_AT, approachDelayMs: 0,
    peak: peak * ATTACK_TRAY_FLIGHT_SECONDS, strength: 0 }
}

/** t runs from 0 to 1 over the selected route's duration. */
export function combatTrayArrivalFrame(
  from: TrayFlightPose,
  to: TrayFlightPose,
  t: number,
  tileY: number,
  side: number,
  otherHome?: TrayFlightPose | null,
): TrayFlightPose {
  const homeAxis = otherHome ? Math.atan2(side * (from.x - otherHome.x), side * (from.z - otherHome.z)) : to.yaw
  const { seconds, reverseSeconds, lockAt, strength } = trayApproachTiming(to.yaw, homeAxis)
  const elapsed = clamp01(t) * seconds
  const remaining = lockAt - elapsed
  const gapX = Math.sin(to.yaw) * side * COMBAT_TRAY_LOCK_GAP
  const gapZ = Math.cos(to.yaw) * side * COMBAT_TRAY_LOCK_GAP
  const staged = { ...to, x: to.x + gapX, z: to.z + gapZ }
  const rise = (ATTACK_TRAY_TRAVEL_START - 0.12 * strength) * ATTACK_TRAY_FLIGHT_SECONDS
  const bodyY = lerp(from.bodyY, to.bodyY, smooth(elapsed / rise))
  // Both routes pause at the same gap, then draw together at the same speed.
  if (remaining <= CATCH_SECONDS + LOCK_SECONDS) {
    const draw = clamp01(1 - remaining / LOCK_SECONDS) ** 2
    return { ...to, x: to.x + gapX * (1 - draw), z: to.z + gapZ * (1 - draw), bodyY }
  }
  if (strength > 0) {
    const reverseTime = reverseSeconds - elapsed
    const reverse = combatTrayPathFrame(to, from, side, homeAxis, ATTACK_TRAY_REACH * 2,
      DEFAULT_FLOATING_TRAY.depth * ATTACK_TRAY_SCALE, reverseTime)
    // Only blend into the catch once the reverse turn is fully straight.
    const straight = COMBAT_TRAY_STEER_START_SECONDS - STEER_RAMP
    const weight = smooth((reverseTime - LOCK_SECONDS) / (straight - LOCK_SECONDS))
    return {
      x: lerp(staged.x, reverse.x, weight),
      z: lerp(staged.z, reverse.z, weight),
      yaw: reverse.yaw,
      bodyY,
    }
  }
  const approach = attackTrayFlightFrame(from, staged, t, tileY)
  const alignedAt = ATTACK_TRAY_TRAVEL_START + ATTACK_TRAY_TRAVEL_DURATION / 2
  return { ...approach, bodyY, yaw: lerpAngle(from.yaw, to.yaw, smooth(t / alignedAt)) }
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
