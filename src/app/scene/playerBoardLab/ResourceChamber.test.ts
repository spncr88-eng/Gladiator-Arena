import { describe, expect, it } from 'vitest'
import { cellLayout } from './ResourceChamber'

describe('ResourceChamber cellLayout', () => {
  it('uses exactly max cells and keeps outer width fixed', () => {
    const chamberW = 2.4
    for (const max of [6, 8, 10, 13, 20]) {
      const layout = cellLayout(max, chamberW)
      expect(layout.safeMax).toBe(max)
      const span = layout.safeMax * layout.cellW + (layout.safeMax - 1) * layout.gap
      expect(span).toBeCloseTo(layout.innerW, 6)
      expect(layout.cellW).toBeGreaterThan(0)
    }
  })

  it('shrinks cells when max increases', () => {
    const a = cellLayout(10, 2.4)
    const b = cellLayout(20, 2.4)
    expect(b.cellW).toBeLessThan(a.cellW)
    expect(a.innerW).toBeCloseTo(b.innerW, 6)
  })
})
