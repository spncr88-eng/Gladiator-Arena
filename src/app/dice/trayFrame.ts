/** Local-space tray half-extents (pre-scale). */
export const TRAY = {
  halfW: 2.15,
  halfD: 1.7,
  wallH: 2.5,
} as const

/**
 * Explicit tray coordinate contract for physics.
 *
 * Mesh parenting moves colliders with the scene graph, but Rapier
 * `setTranslation` / `translation()` are world-space. All toss, clamp,
 * and recovery math must go through this frame so dice stay inside a
 * translated / scaled station.
 */
export type TrayFrame = {
  /** World position of tray local origin (tray floor center). */
  origin: readonly [number, number, number]
  /** Uniform scale applied to tray local units. */
  scale: number
}

export const IDENTITY_TRAY_FRAME: TrayFrame = {
  origin: [0, 0, 0],
  scale: 1,
}

export type Vec3 = { x: number; y: number; z: number }

export function trayLocalToWorld(frame: TrayFrame, local: Vec3): Vec3 {
  const s = frame.scale
  return {
    x: frame.origin[0] + local.x * s,
    y: frame.origin[1] + local.y * s,
    z: frame.origin[2] + local.z * s,
  }
}

export function trayWorldToLocal(frame: TrayFrame, world: Vec3): Vec3 {
  const s = frame.scale === 0 ? 1 : frame.scale
  return {
    x: (world.x - frame.origin[0]) / s,
    y: (world.y - frame.origin[1]) / s,
    z: (world.z - frame.origin[2]) / s,
  }
}

/** Half-extents and wall height in world units for this frame. */
export function trayWorldExtents(frame: TrayFrame) {
  return {
    halfW: TRAY.halfW * frame.scale,
    halfD: TRAY.halfD * frame.scale,
    wallH: TRAY.wallH * frame.scale,
  }
}

/**
 * Clamp a world-space point into the tray interior (with margin in local
 * tray units, matching historical CombatDie recovery).
 */
export function clampWorldToTray(
  frame: TrayFrame,
  world: Vec3,
  marginLocal = 0.55,
  insetLocal = 0.65,
): Vec3 {
  const local = trayWorldToLocal(frame, world)
  const clampedLocal: Vec3 = {
    x: Math.min(
      TRAY.halfW - insetLocal,
      Math.max(-(TRAY.halfW - insetLocal), local.x),
    ),
    y: Math.min(TRAY.wallH - 0.4, Math.max(0.5, local.y)),
    z: Math.min(
      TRAY.halfD - insetLocal,
      Math.max(-(TRAY.halfD - insetLocal), local.z),
    ),
  }
  // If already inside soft margin bounds, keep original world (avoid jitter)
  if (
    Math.abs(local.x) <= TRAY.halfW - marginLocal &&
    Math.abs(local.z) <= TRAY.halfD - marginLocal &&
    local.y <= TRAY.wallH - 0.2 &&
    local.y >= -0.4
  ) {
    return world
  }
  return trayLocalToWorld(frame, clampedLocal)
}

export function isOutsideTray(
  frame: TrayFrame,
  world: Vec3,
  marginLocal = 0.55,
): boolean {
  const local = trayWorldToLocal(frame, world)
  return (
    Math.abs(local.x) > TRAY.halfW - marginLocal ||
    Math.abs(local.z) > TRAY.halfD - marginLocal ||
    local.y > TRAY.wallH - 0.2 ||
    local.y < -0.4
  )
}
