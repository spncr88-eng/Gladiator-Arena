import type { MovementPathStyle } from './movementPathGeometry'

/** Saved pre-experiment tuning. Keep this preset intact for an exact Classic rollback. */
export const CLASSIC_MOVEMENT_TUNING = {
  speedHexesPerSecond: 2.7,
  singleHexSpeedMultiplier: 0.8,
  easeSeconds: 0.24,
  rotationResponse: 14,
  rotationRadiansPerSecond: Math.PI * 3,
  arrivalFacingSeconds: 0.28,
  turnLookAheadHexes: 0.12,
  cornerRadiusHexes: 0.18,
  previewStrength: 0.65,
  passageStrength: 0.8,
  highlightLeadHexes: 0.65,
  highlightRiseSeconds: 0.035,
  highlightHoldSeconds: 0.18,
  destinationHoldSeconds: 0.42,
  highlightFadeSeconds: 0.48,
}

/** Presentation only. Set pathStyle to 'classic' to restore the previous path exactly. */
export const MOVEMENT_ANIMATION = {
  ...CLASSIC_MOVEMENT_TUNING,
  pathStyle: 'sweeping' as MovementPathStyle,
  sweepingCornerRadiusHexes: 0.5,
}

export function passageHighlight(age: number, destination: boolean): number {
  if (age < 0) return 0
  const tuning = MOVEMENT_ANIMATION
  const rise = tuning.highlightRiseSeconds
  const hold = destination ? tuning.destinationHoldSeconds : tuning.highlightHoldSeconds
  const smooth = (t: number) => t * t * (3 - 2 * t)
  if (age < rise) return tuning.passageStrength * smooth(age / rise)
  const fade = Math.min(1, Math.max(0, (age - rise - hold) / tuning.highlightFadeSeconds))
  return tuning.passageStrength * (1 - smooth(fade))
}
