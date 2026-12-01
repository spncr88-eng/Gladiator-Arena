import { describe, expect, it } from 'vitest'
import { createBeveledHexGeometry } from './beveledHexGeometry'

describe('createBeveledHexGeometry', () => {
  it('builds a centered Y-up hex with UVs', () => {
    const geo = createBeveledHexGeometry(1, 0.07, 0.03)
    expect(geo.attributes.position.count).toBeGreaterThan(20)
    expect(geo.attributes.uv).toBeTruthy()
    geo.computeBoundingBox()
    const bb = geo.boundingBox!
    expect(bb.min.y).toBeLessThan(0)
    expect(bb.max.y).toBeGreaterThan(0)
    expect(Math.abs(bb.min.y + bb.max.y)).toBeLessThan(0.01)
    // Flat-top footprint roughly within radius + bevel
    expect(Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x))).toBeLessThan(1.1)
    expect(Math.max(Math.abs(bb.min.z), Math.abs(bb.max.z))).toBeLessThan(1.1)
  })
})
