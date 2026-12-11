const STORAGE_KEY = 'arena-tray-momentum-v1'

/** How much of the drag is kept so a continuous push can be measured. Velocity still uses `sampleWindow`. */
export const TRAY_GESTURE_MEMORY = 1.2

/** A segment slower than this ends the continuous push. */
const GESTURE_PAUSE_SPEED = 0.15

/** A step more than 60° off the release direction ends the push. */
const GESTURE_ALIGNMENT = 0.5

/**
 * Playtest knobs for the floating tray's release.
 * The 2D prototype liked 43% of the release speed over 1.55s of cubic ease-out.
 * World units here are the 3D table, so the speed cap is only a starting point.
 * The extra fields default to that same coast. Experiment changes them from the panel.
 */
export type TrayMomentumTuning = {
  /** Seconds of recent pointer motion sampled at release. */
  sampleWindow: number
  /** Fraction of the release speed the tray inherits. */
  velocityMultiplier: number
  /** Seconds the coast takes to settle at a full throw. */
  glideDuration: number
  /** Release speed below this leaves the tray where it is. */
  minReleaseSpeed: number
  /** Release speed above this is treated as this fast. */
  maxReleaseSpeed: number
  /** Lock the coast to the tray's side and corner edges. */
  snapDirections: boolean
  /**
   * Velocity decay power. 2 is cubic ease-out, 1.5 is hybrid, 1 is constant deceleration.
   * Distance stays on the cubic integral, so the curve does not change how far a throw goes.
   */
  decelExponent: number
  /**
   * 1 follows pointer speed in a straight line.
   * Higher values give medium pushes more of the cap, and a max-speed release stays at the cap.
   */
  throwResponse: number
  /** When on, a long recent push adds a little speed on top of the release velocity. */
  swipeEnabled: boolean
  /** Largest extra fraction of speed a long push can add. 0.2 is 20%. */
  swipeBonus: number
  /** Continuous push distance, in world units, that earns the whole swipe bonus. */
  swipeReach: number
}

export const DEFAULT_TRAY_MOMENTUM: TrayMomentumTuning = {
  sampleWindow: 0.09,
  velocityMultiplier: 0.43,
  glideDuration: 1.55,
  minReleaseSpeed: 0.6,
  maxReleaseSpeed: 24,
  snapDirections: true,
  decelExponent: 2,
  throwResponse: 1,
  swipeEnabled: false,
  swipeBonus: 0.2,
  swipeReach: 4,
}

/** The coast already in the game: cubic ease-out, linear throw strength, no swipe bonus. */
export const CURRENT_GLIDE_FEEL = {
  decelExponent: 2,
  throwResponse: 1,
  swipeEnabled: false,
} as const

/** Hybrid slowdown and a softer throw curve. The swipe bonus stays off until it is switched on. */
export const EXPERIMENT_GLIDE_FEEL = {
  decelExponent: 1.5,
  throwResponse: 1.5,
  swipeEnabled: false,
  swipeBonus: 0.2,
} as const

export type GlideSample = {
  x: number
  z: number
  time: number
}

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

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

export function sanitizeTrayMomentum(raw: Partial<TrayMomentumTuning> | null | undefined): TrayMomentumTuning {
  return {
    sampleWindow: clampNumber(raw?.sampleWindow, DEFAULT_TRAY_MOMENTUM.sampleWindow, 0.02, 0.4),
    velocityMultiplier: clampNumber(raw?.velocityMultiplier, DEFAULT_TRAY_MOMENTUM.velocityMultiplier, 0, 1.5),
    glideDuration: clampNumber(raw?.glideDuration, DEFAULT_TRAY_MOMENTUM.glideDuration, 0.2, 4),
    minReleaseSpeed: clampNumber(raw?.minReleaseSpeed, DEFAULT_TRAY_MOMENTUM.minReleaseSpeed, 0, 8),
    maxReleaseSpeed: clampNumber(raw?.maxReleaseSpeed, DEFAULT_TRAY_MOMENTUM.maxReleaseSpeed, 1, 80),
    snapDirections: raw?.snapDirections !== false,
    decelExponent: clampNumber(raw?.decelExponent, DEFAULT_TRAY_MOMENTUM.decelExponent, 1, 2.5),
    throwResponse: clampNumber(raw?.throwResponse, DEFAULT_TRAY_MOMENTUM.throwResponse, 1, 3),
    swipeEnabled: raw?.swipeEnabled === true,
    swipeBonus: clampNumber(raw?.swipeBonus, DEFAULT_TRAY_MOMENTUM.swipeBonus, 0, 0.6),
    swipeReach: clampNumber(raw?.swipeReach, DEFAULT_TRAY_MOMENTUM.swipeReach, 0.5, 16),
  }
}

/** Cubic ease-out. Fast at the start, settled at the end. Velocity falls with the square of the time left. */
export function cubicEaseOut(u: number): number {
  const t = Math.min(1, Math.max(0, u))
  return 1 - (1 - t) ** 3
}

/**
 * Fraction of the coast distance covered at normalized time `u`.
 * `exponent` is the velocity power: 2 cubic, 1.5 hybrid, 1 constant deceleration.
 * The same distance is spread differently. A lower power keeps more speed into the middle.
 */
export function glideDecelProgress(u: number, exponent: number): number {
  const t = Math.min(1, Math.max(0, u))
  return 1 - (1 - t) ** (exponent + 1)
}

/**
 * Pointer speed after the throw-response curve, still before inherit.
 * Response 1 leaves the speed unchanged. Higher responses lift everything under the cap.
 */
export function shapedReleaseSpeed(pointerSpeed: number, tuning: TrayMomentumTuning): number {
  const maxSpeed = Math.max(tuning.maxReleaseSpeed, 0)
  if (maxSpeed <= 0) return 0
  const fraction = Math.min(1, Math.max(0, pointerSpeed / maxSpeed))
  const response = Math.max(tuning.throwResponse, 1)
  return maxSpeed * fraction ** (1 / response)
}

/**
 * Pointer velocity at release, in world units per second.
 * A mouse that has stopped contributes nothing.
 * The result is the inherited speed, before directional snapping.
 */
export function sampleReleaseVelocity(
  samples: readonly GlideSample[],
  tuning: TrayMomentumTuning,
  now: number,
): { x: number; z: number } {
  const window = tuning.sampleWindow
  const recent = samples.filter((sample) => now - sample.time <= window && now - sample.time >= 0)
  const first = recent[0]
  const last = recent[recent.length - 1]
  if (!first || !last) return { x: 0, z: 0 }
  const dt = last.time - first.time
  if (dt <= 0.001) return { x: 0, z: 0 }
  const pointerX = (last.x - first.x) / dt
  const pointerZ = (last.z - first.z) / dt
  const pointerSpeed = Math.hypot(pointerX, pointerZ)
  if (pointerSpeed < tuning.minReleaseSpeed) return { x: 0, z: 0 }
  const inherited = shapedReleaseSpeed(pointerSpeed, tuning) * Math.max(0, tuning.velocityMultiplier)
  if (inherited <= 0) return { x: 0, z: 0 }
  const scale = inherited / pointerSpeed
  return { x: pointerX * scale, z: pointerZ * scale }
}

/**
 * Length of the recent push in the release direction.
 * Walking stops when the pointer pauses or turns sharply, so an earlier shove does not linger.
 * A release with no velocity must ignore this distance.
 */
export function continuousSwipeDistance(
  samples: readonly GlideSample[],
  releaseDir: { x: number; z: number },
): number {
  const dirSpeed = Math.hypot(releaseDir.x, releaseDir.z)
  if (dirSpeed === 0 || samples.length < 2) return 0
  const dirX = releaseDir.x / dirSpeed
  const dirZ = releaseDir.z / dirSpeed
  let distance = 0
  for (let i = samples.length - 1; i > 0; i--) {
    const newer = samples[i]!
    const older = samples[i - 1]!
    const dt = newer.time - older.time
    if (dt <= 0) continue
    const dx = newer.x - older.x
    const dz = newer.z - older.z
    const step = Math.hypot(dx, dz)
    if (step / dt < GESTURE_PAUSE_SPEED) break
    const along = dx * dirX + dz * dirZ
    if (along <= 0 || along / step < GESTURE_ALIGNMENT) break
    distance += along
  }
  return distance
}

/** 1 when swipe is off. Otherwise up to `1 + swipeBonus` for a push that reaches `swipeReach`. */
export function swipeMomentumScale(gestureDistance: number, tuning: TrayMomentumTuning): number {
  if (!tuning.swipeEnabled || tuning.swipeBonus <= 0 || tuning.swipeReach <= 0) return 1
  const fraction = Math.min(1, Math.max(0, gestureDistance / tuning.swipeReach))
  return 1 + tuning.swipeBonus * fraction
}

/**
 * How long the coast lasts. `glideDuration` is a full throw.
 * A release at the speed cap uses that whole time. A gentle one is much shorter,
 * and speeds between them land in between.
 */
export function glideDurationForRelease(speed: number, tuning: TrayMomentumTuning): number {
  const inherit = Math.max(0, tuning.velocityMultiplier)
  const fullSpeed = Math.max(tuning.maxReleaseSpeed, 0) * inherit
  const slowSpeed = Math.max(0, tuning.minReleaseSpeed) * inherit
  const fullDuration = tuning.glideDuration
  const gentleDuration = fullDuration * 0.25
  if (!(fullSpeed > slowSpeed) || speed <= slowSpeed) return gentleDuration
  const span = Math.min(1, (speed - slowSpeed) / (fullSpeed - slowSpeed))
  return gentleDuration + (fullDuration - gentleDuration) * span
}

/**
 * A coast whose travel is opening speed times duration / 3.
 * That is the cubic ease-out distance. Other curves use the same distance
 * and only change how it is spread, so switching curves does not throw farther.
 */
export function planTrayGlide(
  origin: { x: number; z: number },
  velocity: { x: number; z: number },
  duration: number,
  now: number,
  exponent = 2,
): TrayGlidePlan | null {
  const speed = Math.hypot(velocity.x, velocity.z)
  if (speed === 0 || duration <= 0) return null
  return {
    originX: origin.x,
    originZ: origin.z,
    dirX: velocity.x / speed,
    dirZ: velocity.z / speed,
    distance: (speed * duration) / 3,
    duration,
    startedAt: now,
    exponent,
  }
}

/**
 * Release coast for a floating tray.
 * A stopped pointer stays put even if the drag moved earlier.
 * Swipe bonus scales speed only, and only after a real release velocity exists.
 * Duration follows the speed before that bonus, so the bonus cannot also stretch the coast.
 */
export function planFloatingRelease(
  samples: readonly GlideSample[],
  origin: { x: number; z: number },
  tuning: TrayMomentumTuning,
  now: number,
  yaw: number,
): TrayGlidePlan | null {
  let velocity = sampleReleaseVelocity(samples, tuning, now)
  const baseSpeed = Math.hypot(velocity.x, velocity.z)
  if (baseSpeed === 0) return null
  const bonus = swipeMomentumScale(continuousSwipeDistance(samples, velocity), tuning)
  velocity = { x: velocity.x * bonus, z: velocity.z * bonus }
  if (tuning.snapDirections) velocity = snapGlideToTray(velocity, yaw)
  const duration = glideDurationForRelease(baseSpeed, tuning)
  return planTrayGlide(origin, velocity, duration, now, tuning.decelExponent)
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

/** Stay inside the table. Hitting the edge stops the coast instead of sliding along it. */
export function glideWithinBounds(
  point: { x: number; z: number },
  clamp: (x: number, z: number) => { x: number; z: number },
): { place: { x: number; z: number }; blocked: boolean } {
  const place = clamp(point.x, point.z)
  return { place, blocked: place.x !== point.x || place.z !== point.z }
}

/** Nearest horizontal, vertical, or 45° line, keeping the same length. */
export function snapToEightWay(x: number, y: number): { x: number; y: number } {
  const length = Math.hypot(x, y)
  if (length === 0) return { x: 0, y: 0 }
  const step = Math.PI / 4
  const angle = Math.round(Math.atan2(y, x) / step) * step
  return { x: Math.cos(angle) * length, y: Math.sin(angle) * length }
}

/**
 * Point a coast along the nearest side or corner of the tray.
 * Yaw is the tray's rotation.y. Speed stays the same.
 * Sides face the tray's width and depth. Corners face the 45° chamfers.
 */
export function snapGlideToTray(
  velocity: { x: number; z: number },
  yaw: number,
): { x: number; z: number } {
  const speed = Math.hypot(velocity.x, velocity.z)
  if (speed === 0) return { x: 0, z: 0 }
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  const localX = velocity.x * cos - velocity.z * sin
  const localZ = velocity.x * sin + velocity.z * cos
  const snapped = snapToEightWay(localX, localZ)
  return {
    x: snapped.x * cos + snapped.y * sin,
    z: -snapped.x * sin + snapped.y * cos,
  }
}

/**
 * Point a table glide along the nearest straight, vertical, or 45° line on screen.
 * World speed stays the same, so the throw still decides the distance.
 * axisX and axisZ are how one world unit of X and Z show up on screen.
 */
export function snapGlideToScreen(
  velocity: { x: number; z: number },
  axisX: { x: number; y: number },
  axisZ: { x: number; y: number },
): { x: number; z: number } {
  const speed = Math.hypot(velocity.x, velocity.z)
  if (speed === 0) return { x: 0, z: 0 }
  const screenX = velocity.x * axisX.x + velocity.z * axisZ.x
  const screenY = velocity.x * axisX.y + velocity.z * axisZ.y
  const snapped = snapToEightWay(screenX, screenY)
  const det = axisX.x * axisZ.y - axisZ.x * axisX.y
  if (Math.abs(det) < 1e-8) return velocity
  const worldX = (snapped.x * axisZ.y - snapped.y * axisZ.x) / det
  const worldZ = (axisX.x * snapped.y - axisX.y * snapped.x) / det
  const solved = Math.hypot(worldX, worldZ)
  if (solved === 0) return velocity
  const scale = speed / solved
  return { x: worldX * scale, z: worldZ * scale }
}

const listeners = new Set<() => void>()
let settings = loadSettings()

function loadSettings(): TrayMomentumTuning {
  try {
    return sanitizeTrayMomentum(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as TrayMomentumTuning)
  } catch {
    return { ...DEFAULT_TRAY_MOMENTUM }
  }
}

function publish(next: TrayMomentumTuning) {
  settings = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch { /* The open tray still uses the sliders. */ }
  for (const listener of listeners) listener()
}

export function subscribeTrayMomentum(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getTrayMomentum(): TrayMomentumTuning {
  return settings
}

export function setTrayMomentum(patch: Partial<TrayMomentumTuning>): void {
  publish(sanitizeTrayMomentum({ ...settings, ...patch }))
}
