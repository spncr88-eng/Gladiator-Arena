import { describe, expect, it } from 'vitest'
import { clearCardExterior } from './cardSilhouette'

describe('card exterior transparency', () => {
  it('removes exterior black while retaining gold borders, enclosed black art and all RGB values', () => {
    const width = 100, height = 140
    const data = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const frame = x >= 5 && x <= 94 && y >= 5 && y <= 134 && (x === 5 || x === 94 || y === 5 || y === 134)
      data.set(frame ? [220, 150, 45, 255] : [10, 10, 10, 255], i)
    }
    const before = data.slice()
    clearCardExterior(data, width, height)
    expect(data[3]).toBe(0)
    expect(data[(5 * width + 50) * 4 + 3]).toBe(255)
    expect(data[(7 * width + 7) * 4 + 3]).toBe(255)
    expect(data[(70 * width + 50) * 4 + 3]).toBe(255)
    for (let i = 0; i < data.length; i++) if (i % 4 !== 3) expect(data[i]).toBe(before[i])
  })
  it('preserves existing transparent corners and never cuts into the central content', () => {
    const data = new Uint8ClampedArray(100 * 100 * 4)
    for (let i = 3; i < data.length; i += 4) data[i] = 255
    data[3] = 0
    clearCardExterior(data, 100, 100)
    expect(data[3]).toBe(0)
    expect(data[(50 * 100 + 50) * 4 + 3]).toBe(255)
  })
})
