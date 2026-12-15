import { expect, it } from 'vitest'
import { attackDiceScatter } from './attackDiceScatter'
import { slamDiceScatter } from './diceLoadingToss'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'

const interior = floatingTrayInterior({ ...DEFAULT_FLOATING_TRAY, width: 3.52, depth: 2.56, wallThickness: .176 })
function seeded(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32 }
}

it('scatters slam dice across the tray on each replay without stacking them', () => {
  const a = slamDiceScatter(5, interior, seeded(12))
  const b = slamDiceScatter(5, interior, seeded(143))
  expect(a.some((p, i) => Math.hypot(p.x - b[i].x, p.z - b[i].z) > .5)).toBe(true)
  for (let count = 0; count <= 20; count++) {
    for (const random of [seeded(count), () => .5]) {
      const points = slamDiceScatter(count, interior, random)
      expect(points).toHaveLength(count)
      points.forEach((p, i) => {
        expect(Math.abs(p.x) + .39).toBeLessThan(interior.halfW)
        expect(Math.abs(p.z) + .39).toBeLessThan(interior.halfD)
        for (const q of points.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(.4)
      })
    }
  }
})

it('keeps interleaved source colors in their own loose clusters', () => {
  const colors = ['black', 'white', 'red', 'black', 'white', 'black', 'red', 'white']
  const points = attackDiceScatter(colors, interior, seeded(12))
  const black = points.filter((_, i) => colors[i] === 'black')
  const white = points.filter((_, i) => colors[i] === 'white')
  const red = points.filter((_, i) => colors[i] === 'red')
  expect(Math.max(...black.map(p => p.x))).toBeLessThan(Math.min(...white.map(p => p.x)))
  expect(Math.max(...white.map(p => p.x))).toBeLessThan(Math.min(...red.map(p => p.x)))
  expect(new Set(points.map(p => p.z.toFixed(3))).size).toBe(points.length)
})

it('varies offsets and facing each trip, without moving the color groups apart', () => {
  const colors = ['black', 'black', 'black', 'white', 'white']
  const a = attackDiceScatter(colors, interior, seeded(1))
  const b = attackDiceScatter(colors, interior, seeded(2))
  a.forEach((point, i) => {
    expect(point).not.toEqual(b[i])
    expect(Math.hypot(point.x - b[i].x, point.z - b[i].z)).toBeLessThan(.3)
  })
})

it('keeps every supported mixed pool inside the rim with space for the landing roll', () => {
  for (let black = 0; black <= 10; black++) for (let white = 0; white <= 10; white++) for (let red = 0; red <= 10; red++) {
    if (black + white + red > 20) continue
    const colors = [...Array<string>(black).fill('black'), ...Array<string>(white).fill('white'), ...Array<string>(red).fill('red')]
    const points = attackDiceScatter(colors, interior, seeded(black * 117 + white * 31 + red))
    points.forEach((point, i) => {
      expect(Math.abs(point.x) + .36).toBeLessThan(interior.halfW)
      expect(Math.abs(point.z) + .36).toBeLessThan(interior.halfD)
      points.slice(i + 1).forEach(other => expect(Math.hypot(point.x - other.x, point.z - other.z)).toBeGreaterThan(.29))
    })
  }
})
