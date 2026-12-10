import { describe, expect, it } from 'vitest'
import { approachIndex, bracketCenterline, bracketOpeningDeg, bracketVertices } from './attackTargetBrackets'

describe('attack target brackets', () => {
  it('marks both ends of the shared edge for every approach', () => {
    for (let side = 0; side < 6; side++) {
      const vertices = bracketVertices(side)
      expect(new Set(vertices).size).toBe(4)
      expect(vertices).toContain(side)
      expect(vertices).toContain((side + 5) % 6)
    }
  })

  it('uses the same four corners from either end of an axis', () => {
    for (let side = 0; side < 6; side++) {
      expect(new Set(bracketVertices(side))).toEqual(new Set(bracketVertices((side + 3) % 6)))
    }
  })

  it('keeps the north-south corners when the attacker is due north or south', () => {
    expect(new Set(bracketVertices(approachIndex({ q: 0, r: -1 }, { q: 0, r: 0 })))).toEqual(
      new Set([1, 2, 4, 5]),
    )
    expect(new Set(bracketVertices(approachIndex({ q: 0, r: 1 }, { q: 0, r: 0 })))).toEqual(
      new Set([1, 2, 4, 5]),
    )
  })

  it('builds a wide corner that sits outside the hex', () => {
    expect(bracketOpeningDeg()).toBeGreaterThan(130)
    expect(bracketOpeningDeg()).toBeLessThan(140)
    const stroke = bracketCenterline()
    expect(stroke).toHaveLength(3)
    for (const point of stroke) {
      expect(Math.hypot(point.x, point.z)).toBeGreaterThan(1.02)
    }
  })

  it('rotates the corners when the attacker shares an east or west edge', () => {
    expect(new Set(bracketVertices(approachIndex({ q: -1, r: 0 }, { q: 0, r: 0 })))).toEqual(
      new Set([0, 2, 3, 5]),
    )
  })
})