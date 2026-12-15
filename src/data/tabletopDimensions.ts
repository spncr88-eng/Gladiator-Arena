/** Shared physical dimensions for visuals and presentation-only placement limits. */
export const TABLE_WIDTH = 28
export const TABLE_DEPTH = 28
export const FLOATING_TRAY_WIDTH = 4.4
export const FLOATING_TRAY_DEPTH = 3.2
export const ATTACK_TRAY_SCALE = .8

// A joined pair must fit on the tabletop even while rotated. The arena is not a boundary.
const linkedTrayReach = Math.hypot(FLOATING_TRAY_WIDTH / 2, FLOATING_TRAY_DEPTH) * ATTACK_TRAY_SCALE
export const LINKED_TRAY_POSITION_LIMIT = Math.min(TABLE_WIDTH, TABLE_DEPTH) / 2 - linkedTrayReach - .15
