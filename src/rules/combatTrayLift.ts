/** Shared presentation state. Lift never changes combat resources or results. */
export type CombatTrayLift = { from: number; lowered: boolean; at: number }
export const COMBAT_TRAY_LIFT_MS = 900
// Allow a short post-flight lock/settle interval before beginning a ground landing.
export const COMBAT_TRAY_ARRIVAL_MS = 3800

/** Cross the arena and lock at clearance height, then settle at the remembered ground spot. */
export function openingCombatTrayLift(lowered: boolean, startedAt: number): CombatTrayLift | undefined {
  return lowered ? { from: 1, lowered: true, at: startedAt + COMBAT_TRAY_ARRIVAL_MS } : undefined
}

export function combatTrayArrivalReadyAt(lowered: boolean, startedAt: number): number {
  return startedAt + (lowered ? COMBAT_TRAY_ARRIVAL_MS + COMBAT_TRAY_LIFT_MS : 4000)
}

export function combatTrayLiftFraction(lift: CombatTrayLift | undefined, now: number): number {
  if (!lift) return 1
  const seconds = Math.max(0, Math.min(COMBAT_TRAY_LIFT_MS, now - lift.at)) / 1000
  const progress = (1 - Math.exp(-7 * seconds)) / (1 - Math.exp(-7 * COMBAT_TRAY_LIFT_MS / 1000))
  return lift.from + ((lift.lowered ? 0 : 1) - lift.from) * progress
}

export function toggleCombatTrayLift(lift: CombatTrayLift | undefined, now: number): CombatTrayLift {
  return { from: combatTrayLiftFraction(lift, now), lowered: !lift?.lowered, at: now }
}

/** Give a lowered pair time to rise before separation and the normal flight. */
export function combatTrayReturnRiseMs(lift: CombatTrayLift | undefined, now: number): number {
  return Math.ceil((1 - combatTrayLiftFraction(lift, now)) * COMBAT_TRAY_LIFT_MS)
}
