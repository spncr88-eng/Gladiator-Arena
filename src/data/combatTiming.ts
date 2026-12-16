export const ATTACK_TRAY_FLIGHT_SECONDS = 1.6
/** Fractions of the flight when horizontal travel and the final descent begin. */
export const ATTACK_TRAY_TRAVEL_START = 0.36
export const ATTACK_TRAY_LOW_DESCENT_START = 0.84
export const COMBAT_TRAY_LANDING_MS = 1350

/** Shared return timing leaves room for the last die to reach its board socket. */
export const COMBAT_TRAY_SEPARATE_SECONDS = 0.55
// Start steering as the rims clear, while the trays are still moving apart.
export const COMBAT_TRAY_STEER_START_SECONDS = COMBAT_TRAY_SEPARATE_SECONDS - 0.12
export const COMBAT_TRAY_PASS_EXTRA_SECONDS = 0.55
// Separation replaces the lift. Keep the crossing intact, then use the same descent as the arena.
export const COMBAT_TRAY_HOME_CROSSING_SECONDS = (ATTACK_TRAY_LOW_DESCENT_START - ATTACK_TRAY_TRAVEL_START) * ATTACK_TRAY_FLIGHT_SECONDS
export const COMBAT_TRAY_HOME_SECONDS = COMBAT_TRAY_HOME_CROSSING_SECONDS + COMBAT_TRAY_LANDING_MS / 1000
export const COMBAT_TRAY_RETURN_SECONDS = COMBAT_TRAY_STEER_START_SECONDS + COMBAT_TRAY_PASS_EXTRA_SECONDS + COMBAT_TRAY_HOME_SECONDS
export const COMBAT_RETURN_MS = Math.ceil((COMBAT_TRAY_RETURN_SECONDS + 1.7) * 1000)
