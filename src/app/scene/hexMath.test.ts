import { describe, expect, it } from 'vitest'
import { hexToWorld, worldToHex } from './hexMath'

describe('hexMath world ↔ axial', () => {
  it('round-trips hex centers through worldToHex', () => {
    const size = 1
    const samples = [
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: -1, r: 1 },
      { q: 2, r: -1 },
      { q: -3, r: 2 },
    ]
    for (const hex of samples) {
      const [x, , z] = hexToWorld(hex, size)
      expect(worldToHex(x, z, size)).toEqual(hex)
    }
  })

  it('snaps nearby world points to the nearest hex', () => {
    const [x, , z] = hexToWorld({ q: 1, r: 0 }, 1)
    expect(worldToHex(x + 0.2, z - 0.15, 1)).toEqual({ q: 1, r: 0 })
  })
})
