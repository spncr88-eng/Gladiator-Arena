/** Shared return timing leaves room for the last die to reach its board socket. */
export const COMBAT_TRAY_SEPARATE_SECONDS = 0.55
export const COMBAT_TRAY_RETURN_PAUSE_SECONDS = 0.2
export const COMBAT_TRAY_TURN_SECONDS = 0.55
// Separation replaces the original flight's 36% lift/preparation phase.
// Keep the remaining crossing and landing at their original speed.
export const COMBAT_TRAY_HOME_SECONDS = 1.6 * (1 - 0.36)
export const COMBAT_TRAY_RETURN_SECONDS = COMBAT_TRAY_SEPARATE_SECONDS + COMBAT_TRAY_RETURN_PAUSE_SECONDS + COMBAT_TRAY_TURN_SECONDS + COMBAT_TRAY_HOME_SECONDS
export const COMBAT_RETURN_MS = Math.ceil((COMBAT_TRAY_RETURN_SECONDS + 1.7) * 1000)
