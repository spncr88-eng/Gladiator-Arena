import { describe, expect, it } from 'vitest'
import {
  STONE_UV_RADIUS,
  createBeveledFlatTopHexGeometry,
  rotateHexUvs,
} from './beveledHexGeometry'

describe('createBeveledFlatTopHexGeometry', () => {
  it('maps top corners to the pack UV hex radius', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    const uv = geo.getAttribute('uv')
    const normal = geo.getAttribute('normal')
    let maxR = 0
    for (let i = 0; i < uv.count; i++) {
      if (normal.getY(i) < 0.99) continue
      const du = uv.getX(i) - 0.5
      const dv = uv.getY(i) - 0.5
      maxR = Math.max(maxR, Math.hypot(du, dv))
    }
    expect(maxR).toBeCloseTo(STONE_UV_RADIUS, 5)
  })

  it('keeps two material groups (top, sides)', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    expect(geo.groups).toHaveLength(2)
    expect(geo.groups[0].materialIndex).toBe(0)
    expect(geo.groups[1].materialIndex).toBe(1)
  })

  it('rotates UVs in 60° steps about the texture center', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    const rotated = rotateHexUvs(geo, 1)
    const a = geo.getAttribute('uv')
    const b = rotated.getAttribute('uv')
    expect(b.getX(0)).toBeCloseTo(0.5, 5)
    expect(b.getY(0)).toBeCloseTo(0.5, 5)
    let moved = false
    for (let i = 1; i < 7; i++) {
      if (
        Math.abs(a.getX(i) - b.getX(i)) > 1e-6 ||
        Math.abs(a.getY(i) - b.getY(i)) > 1e-6
      ) {
        moved = true
      }
    }
    expect(moved).toBe(true)
  })
})
