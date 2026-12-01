import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import {
  STONE_UV_RADIUS,
  createBeveledFlatTopHexGeometry,
  rotateHexUvs,
} from './beveledHexGeometry'

describe('createBeveledFlatTopHexGeometry', () => {
  it('maps top corners to the pack UV hex radius', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    const uv = geo.getAttribute('uv')
    const group = geo.groups[0]
    let maxR = 0
    for (let j = group.start; j < group.start + group.count; j++) {
      const i = geo.index!.getX(j)
      const du = uv.getX(i) - 0.5
      const dv = uv.getY(i) - 0.5
      maxR = Math.max(maxR, Math.hypot(du, dv))
    }
    expect(maxR).toBeCloseTo(STONE_UV_RADIUS, 5)
  })

  it('keeps three material groups (top, bevel, sides)', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    expect(geo.groups).toHaveLength(3)
    expect(geo.groups[0].materialIndex).toBe(0)
    expect(geo.groups[1].materialIndex).toBe(1)
    expect(geo.groups[2].materialIndex).toBe(2)
  })

  it('rotates only flat-top UVs in 60° steps', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    const rotated = rotateHexUvs(geo, 1)
    const a = geo.getAttribute('uv')
    const b = rotated.getAttribute('uv')
    const topVertices = new Set(Array.from({ length: geo.groups[0].count }, (_, i) => geo.index!.getX(i)))
    expect(b.getX(0)).toBeCloseTo(0.5, 5)
    expect(b.getY(0)).toBeCloseTo(0.5, 5)
    let topMoved = false
    let bevelUnchanged = true
    for (let i = 0; i < a.count; i++) {
      const moved =
        Math.abs(a.getX(i) - b.getX(i)) > 1e-6 ||
        Math.abs(a.getY(i) - b.getY(i)) > 1e-6
      if (topVertices.has(i)) {
        if (moved) topMoved = true
      } else {
        if (moved) bevelUnchanged = false
      }
    }
    expect(topMoved).toBe(true)
    expect(bevelUnchanged).toBe(true)
  })

  it('preserves the approved top surface, footprint and seating height', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    const pos = geo.getAttribute('position')
    expect(pos.getY(0)).toBeCloseTo(0.08, 6)
    for (let i = 0; i < 6; i++) {
      expect(pos.getX(i + 1)).toBeCloseTo(0.976 * Math.cos(i * Math.PI / 3), 6)
      expect(pos.getZ(i + 1)).toBeCloseTo(-0.976 * Math.sin(i * Math.PI / 3), 6)
      expect(pos.getY(i + 1)).toBeCloseTo(0.08, 6)
    }
    for (let i = 0; i < pos.count; i++) {
      expect(Math.hypot(pos.getX(i), pos.getZ(i))).toBeLessThanOrEqual(0.992001)
      expect(pos.getY(i)).toBeGreaterThanOrEqual(0)
      expect(pos.getY(i)).toBeLessThanOrEqual(0.080001)
    }
  })

  it('keeps every triangle nondegenerate with outward-facing winding', () => {
    const geo = createBeveledFlatTopHexGeometry(1)
    const positions = geo.getAttribute('position')
    const normals = geo.getAttribute('normal')
    for (let i = 0; i < geo.index!.count; i += 3) {
      const ids = [0, 1, 2].map((offset) => geo.index!.getX(i + offset))
      const [a, b, c] = ids.map((id) => new Vector3().fromBufferAttribute(positions, id))
      const cross = b.sub(a).cross(c.sub(a))
      expect(cross.length()).toBeGreaterThan(1e-7)
      expect(cross.normalize().dot(new Vector3().fromBufferAttribute(normals, ids[0]))).toBeGreaterThan(0.99)
    }
  })
})
