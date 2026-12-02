import { describe, expect, it } from 'vitest'
import { obscuringWallSections } from './wallCutaway'

describe('decorative wall visibility', () => {
  it('preserves the complete wall at the normal gameplay camera', () => {
    expect(obscuringWallSections({ x: 8, y: 11, z: 10 }).size).toBe(0)
  })
  it('cuts the near wall at a low angle while retaining the far wall', () => {
    const hidden = obscuringWallSections({ x: 0, y: 4, z: 20 })
    expect(hidden.has(6)).toBe(true)
    expect(hidden.has(2)).toBe(false)
    expect(hidden.size).toBeLessThan(5)
  })
  it('follows camera orbit and never hides walls when the camera is inside', () => {
    const hidden = obscuringWallSections({ x: 0, y: 4, z: -20 })
    expect(hidden.has(2)).toBe(true)
    expect(hidden.has(6)).toBe(false)
    expect(obscuringWallSections({ x: 2.2, y: 2.4, z: 2.8 }).size).toBe(0)
  })
})
