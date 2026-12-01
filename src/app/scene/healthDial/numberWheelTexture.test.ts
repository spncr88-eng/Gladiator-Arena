import { describe, expect, it } from 'vitest'
import { wheelOffsetFor } from './numberWheelTexture'

describe('wheelOffsetFor', () => {
  it('maps higher health to higher UV offset (toward top of strip)', () => {
    const max = 6
    expect(wheelOffsetFor(0, max)).toBe(0)
    expect(wheelOffsetFor(6, max)).toBeCloseTo(6 / 7)
    expect(wheelOffsetFor(3, max)).toBeCloseTo(3 / 7)
    expect(wheelOffsetFor(6, max)).toBeGreaterThan(wheelOffsetFor(5, max))
  })

  it('clamps out-of-range values', () => {
    expect(wheelOffsetFor(-2, 10)).toBe(0)
    expect(wheelOffsetFor(99, 10)).toBeCloseTo(10 / 11)
  })
})
