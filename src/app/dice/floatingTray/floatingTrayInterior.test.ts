import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FLOATING_TRAY,
  floatingTrayInterior,
} from './floatingTrayTypes'

describe('floatingTrayInterior', () => {
  it('exposes a clear inner box smaller than the outer tray', () => {
    const interior = floatingTrayInterior(DEFAULT_FLOATING_TRAY)
    expect(interior.halfW).toBeLessThan(interior.outerHalfW)
    expect(interior.halfD).toBeLessThan(interior.outerHalfD)
    expect(interior.halfW).toBeCloseTo(
      DEFAULT_FLOATING_TRAY.width / 2 - DEFAULT_FLOATING_TRAY.wallThickness,
      5,
    )
    expect(interior.halfD).toBeCloseTo(
      DEFAULT_FLOATING_TRAY.depth / 2 - DEFAULT_FLOATING_TRAY.wallThickness,
      5,
    )
    expect(interior.floorY).toBe(DEFAULT_FLOATING_TRAY.floorThickness)
    expect(interior.wallInnerH).toBe(DEFAULT_FLOATING_TRAY.wallHeight)
  })

  it('keeps positive inner extents when walls are thick', () => {
    const interior = floatingTrayInterior({
      ...DEFAULT_FLOATING_TRAY,
      width: 2,
      depth: 1.5,
      wallThickness: 0.8,
    })
    expect(interior.halfW).toBeGreaterThanOrEqual(0.2)
    expect(interior.halfD).toBeGreaterThanOrEqual(0.2)
  })
})

describe('createFloatingTrayGeometry', () => {
  it('builds disposable wall / floor / rim buffers', async () => {
    const { createFloatingTrayGeometry } = await import(
      './createFloatingTrayGeometry'
    )
    const geo = createFloatingTrayGeometry(DEFAULT_FLOATING_TRAY)
    expect(geo.walls.attributes.position.count).toBeGreaterThan(24)
    expect(geo.floor.attributes.position.count).toBeGreaterThan(8)
    expect(geo.upperRim.attributes.position.count).toBeGreaterThan(24)
    expect(geo.lowerRim.attributes.position.count).toBeGreaterThan(24)
    geo.dispose()
  })
})
