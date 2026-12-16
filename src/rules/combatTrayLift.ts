import { COMBAT_TRAY_LANDING_MS } from '../data/combatTiming'
import type { LinkedTrayPlace } from './combatTrayGlide'
export { COMBAT_TRAY_LANDING_MS }

/** Shared presentation state. Lift never changes combat resources or results. */
export type CombatTrayLift = { from: number; lowered: boolean; at: number; durationMs?: number }
export const COMBAT_TRAY_LIFT_MS = 900
// Allow a short post-flight lock/settle interval before beginning a ground landing.
export const COMBAT_TRAY_ARRIVAL_MS = 3800

/** Cross the arena and lock at clearance height, then settle at the remembered ground spot. */
export function openingCombatTrayLift(lowered: boolean, startedAt: number): CombatTrayLift | undefined {
  return lowered ? { from: 1, lowered: true, at: startedAt + COMBAT_TRAY_ARRIVAL_MS, durationMs: COMBAT_TRAY_LANDING_MS } : undefined
}

export function combatTrayArrivalReadyAt(lowered: boolean, startedAt: number): number {
  return startedAt + (lowered ? COMBAT_TRAY_ARRIVAL_MS + COMBAT_TRAY_LANDING_MS : 4000)
}

/** Extra flight time shifts the descent cue and roll availability together. */
export function openingCombatTraySchedule(place: LinkedTrayPlace | undefined, startedAt: number) {
  const lowered = place?.lowered === true
  const delay = place?.approachDelayMs ?? 0
  const origin = startedAt + (lowered && Number.isFinite(delay) ? Math.max(0, delay) : 0)
  return { lift: openingCombatTrayLift(lowered, origin), busyUntil: combatTrayArrivalReadyAt(lowered, origin) }
}

export function combatTrayLiftProgress(elapsedMs: number, durationMs: number): number {
  const t = Math.max(0, Math.min(1, elapsedMs / durationMs))
  return (1 - Math.exp(-6.3 * t)) / (1 - Math.exp(-6.3))
}

export function combatTrayLiftFraction(lift: CombatTrayLift | undefined, now: number): number {
  if (!lift) return 1
  const progress = combatTrayLiftProgress(now - lift.at, lift.durationMs ?? COMBAT_TRAY_LIFT_MS)
  return lift.from + ((lift.lowered ? 0 : 1) - lift.from) * progress
}

export function toggleCombatTrayLift(lift: CombatTrayLift | undefined, now: number): CombatTrayLift {
  return { from: combatTrayLiftFraction(lift, now), lowered: !lift?.lowered, at: now }
}

/** Give a lowered pair time to rise before separation and the normal flight. */
export function combatTrayReturnRiseMs(lift: CombatTrayLift | undefined, now: number): number {
  return Math.ceil((1 - combatTrayLiftFraction(lift, now)) * COMBAT_TRAY_LIFT_MS)
}
