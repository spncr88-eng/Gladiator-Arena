import { FACING_WHEEL_STEP } from './facingTurn'

const STORAGE_KEY = 'arena-tray-rotation-v1'
const SAME_STOP = 0.02

export type TrayRotationCycle = {
  /** Yaw stops in radians. The first is the default. The last is the final turn once locked. */
  stops: number[]
  finalized: boolean
}

export function yawDistance(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
}

export function lockTrayDefault(yaw: number): TrayRotationCycle {
  return { stops: [yaw], finalized: false }
}

/** Record the pose E should land on next. Ignored once the cycle is final. */
export function pushTrayStop(cycle: TrayRotationCycle, yaw: number): TrayRotationCycle {
  if (cycle.finalized) return cycle
  if (cycle.stops.length === 0) return lockTrayDefault(yaw)
  const last = cycle.stops[cycle.stops.length - 1]!
  if (yawDistance(last, yaw) < SAME_STOP) return cycle
  return { stops: [...cycle.stops, yaw], finalized: false }
}

/**
 * First press locks the current pose as the last stop.
 * A later press does not change the stops — the caller snaps back to default.
 */
export function pressTrayFinal(
  cycle: TrayRotationCycle,
  yaw: number,
): { cycle: TrayRotationCycle; snapToDefault: boolean } {
  if (cycle.finalized && cycle.stops.length > 0) {
    return { cycle, snapToDefault: true }
  }
  const drafted = pushTrayStop(cycle.stops.length > 0 ? cycle : lockTrayDefault(yaw), yaw)
  return { cycle: { stops: drafted.stops, finalized: true }, snapToDefault: false }
}

/**
 * A Shift+wheel notch locked in by mistake. Real stops are much wider.
 * Compared against the previous stop that is being kept.
 */
export function dropSlightStops(stops: number[]): number[] {
  if (stops.length < 2) return stops
  const kept = [stops[0]!]
  for (let index = 1; index < stops.length; index += 1) {
    const stop = stops[index]!
    if (yawDistance(kept[kept.length - 1]!, stop) <= FACING_WHEEL_STEP + 0.01) continue
    kept.push(stop)
  }
  return kept.length === stops.length ? stops : kept
}

/** Next index in the locked cycle. Past the final stop, E returns to default. */
export function stepTrayStop(count: number, index: number, direction: 1 | -1): number {
  if (count <= 0) return 0
  return (index + direction + count) % count
}

type Snapshot = {
  cycle: TrayRotationCycle
  yaw: number
  index: number
  setupOpen: boolean
}

const listeners = new Set<() => void>()
let pose: number | null = null
let snapshot: Snapshot = {
  cycle: loadCycle(),
  yaw: 0,
  index: 0,
  setupOpen: false,
}

function loadCycle(): TrayRotationCycle {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as TrayRotationCycle
    if (!raw || !Array.isArray(raw.stops) || !raw.stops.every((stop) => Number.isFinite(stop))) {
      return { stops: [], finalized: false }
    }
    const stops = dropSlightStops(raw.stops)
    const cycle = { stops, finalized: raw.finalized === true }
    if (stops !== raw.stops) localStorage.setItem(STORAGE_KEY, JSON.stringify(cycle))
    return cycle
  } catch {
    return { stops: [], finalized: false }
  }
}

function publish(next: Snapshot) {
  snapshot = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next.cycle))
  } catch { /* The session still keeps the stops. */ }
  for (const listener of listeners) listener()
}

export function subscribeTrayRotation(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getTrayRotationSnapshot(): Snapshot {
  return snapshot
}

export function isTraySetupOpen(): boolean {
  return snapshot.setupOpen
}

export function toggleTraySetup(): void {
  publish({ ...snapshot, setupOpen: !snapshot.setupOpen })
}

/** The tray reports its live yaw while it is being posed. */
export function reportTrayYaw(yaw: number): void {
  if (snapshot.yaw === yaw) return
  publish({ ...snapshot, yaw })
}

/** One-shot pose the 3D tray should apply on its next frame. */
export function consumeTrayPose(): number | null {
  const next = pose
  pose = null
  return next
}

/** Facing locked as the default stop. Zero when no default has been locked. */
export function defaultTrayYaw(): number {
  return snapshot.cycle.stops[0] ?? 0
}

export function trayRotationIndex(): number {
  return snapshot.index
}

/** Aim the open tray without changing the locked stops. */
export function adoptTrayFacing(yaw: number, index: number): void {
  const count = snapshot.cycle.stops.length
  const nextIndex = count > 0 ? ((index % count) + count) % count : 0
  pose = yaw
  if (snapshot.yaw === yaw && snapshot.index === nextIndex) return
  publish({ ...snapshot, yaw, index: nextIndex })
}

function poseTo(yaw: number, index: number, cycle: TrayRotationCycle = snapshot.cycle) {
  pose = yaw
  publish({ ...snapshot, cycle, yaw, index })
}

export function lockDefaultTrayRotation(): void {
  const cycle = lockTrayDefault(snapshot.yaw)
  poseTo(snapshot.yaw, 0, cycle)
}

export function pushNextTrayRotation(): void {
  const cycle = pushTrayStop(snapshot.cycle, snapshot.yaw)
  poseTo(snapshot.yaw, Math.max(0, cycle.stops.length - 1), cycle)
}

export function pressFinalTrayRotation(): void {
  const result = pressTrayFinal(snapshot.cycle, snapshot.yaw)
  if (result.snapToDefault) {
    const home = result.cycle.stops[0] ?? 0
    poseTo(home, 0, result.cycle)
    return
  }
  poseTo(snapshot.yaw, Math.max(0, result.cycle.stops.length - 1), result.cycle)
}

export function stepLockedTrayRotation(direction: 1 | -1): number | null {
  const { cycle, index } = snapshot
  if (!cycle.finalized || cycle.stops.length === 0) return null
  const nextIndex = stepTrayStop(cycle.stops.length, index, direction)
  const yaw = cycle.stops[nextIndex] ?? cycle.stops[0]!
  poseTo(yaw, nextIndex)
  return yaw
}
