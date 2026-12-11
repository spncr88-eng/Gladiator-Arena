/** One key tap: 45°. Positive yaw turns the piece left on the table. */
export const FACING_STEP = Math.PI / 4

/** One Shift+wheel notch. */
export const FACING_WHEEL_STEP = Math.PI / 36

/**
 * Q turns left, E turns right.
 * Positive yaw is the left turn players see from the table.
 */
export function keyFacingDelta(key: string): number {
  const name = key.toLowerCase()
  if (name === 'q') return FACING_STEP
  if (name === 'e') return -FACING_STEP
  return 0
}

/** Shift+wheel. Scroll down and scroll up turn opposite ways. */
export function wheelFacingDelta(deltaY: number): number {
  if (!deltaY) return 0
  return -Math.sign(deltaY) * FACING_WHEEL_STEP
}
