import { describe, expect, it } from 'vitest'
import { FACING_STEP, keyFacingDelta, wheelFacingDelta } from './facingTurn'

describe('facing turns', () => {
  it('turns left on Q and right on E', () => {
    expect(keyFacingDelta('q')).toBe(FACING_STEP)
    expect(keyFacingDelta('Q')).toBe(FACING_STEP)
    expect(keyFacingDelta('e')).toBe(-FACING_STEP)
    expect(keyFacingDelta('E')).toBe(-FACING_STEP)
    expect(keyFacingDelta('w')).toBe(0)
    expect(FACING_STEP).toBeCloseTo(Math.PI / 4)
  })

  it('uses the wheel notch without a vertical move', () => {
    expect(wheelFacingDelta(100)).toBe(-wheelFacingDelta(-100))
    expect(Math.abs(wheelFacingDelta(1))).toBeLessThan(FACING_STEP)
    expect(wheelFacingDelta(0)).toBe(0)
  })
})