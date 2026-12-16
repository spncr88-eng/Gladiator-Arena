import { expect, it } from 'vitest'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexToWorld, worldToHex } from './hexMath'
import { CLASSIC_MOVEMENT_TUNING, MOVEMENT_ANIMATION } from './movementAnimationTuning'
import { movementPathGeometry, type MovementPathStyle } from './movementPathGeometry'

const neighbors = [{ q: 1, r: 0 }, { q: 0, r: 1 }, { q: -1, r: 1 },
  { q: -1, r: 0 }, { q: 0, r: -1 }, { q: 1, r: -1 }]
const build = (path: HexCoord[], style: MovementPathStyle) => movementPathGeometry(path, style,
  CLASSIC_MOVEMENT_TUNING.cornerRadiusHexes, MOVEMENT_ANIMATION.sweepingCornerRadiusHexes)
const key = (hex: HexCoord) => `${hex.q},${hex.r}`

it('takes a noticeably broader off-center curve while retaining Classic and exact endpoints', () => {
  const path = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: 1 }]
  const classic = build(path, 'classic'), sweeping = build(path, 'sweeping')
  const [x, , z] = hexToWorld(path[1], ARENA_CONFIG.hexSize)
  const closest = (route: typeof classic) => Math.min(...route.samples.map(p => Math.hypot(p.x - x, p.z - z)))
  expect(closest(sweeping)).toBeGreaterThan(closest(classic) * 2.5)
  expect(classic.samples).toHaveLength(19) // Original entry + 16 corner subdivisions.
  expect(sweeping.samples[0]).toEqual(classic.samples[0])
  const end = hexToWorld(path[2], ARENA_CONFIG.hexSize)
  expect(sweeping.samples.at(-1)).toMatchObject({ x: end[0], z: end[2] })
  expect(sweeping.markers).toHaveLength(path.length)
  expect(sweeping.length).toBeLessThan(classic.length)
})

it.each(['classic', 'sweeping'] as const)('keeps every three-step route in its chosen hexes, in order (%s)', style => {
  function check(path: HexCoord[]) {
    if (path.length < 4) {
      const last = path.at(-1)!
      for (const direction of neighbors) {
        const next = { q: last.q + direction.q, r: last.r + direction.r }
        if (!path.some(hex => key(hex) === key(next))) check([...path, next])
      }
      return
    }
    const route = build(path, style)
    const visited: string[] = []
    for (const point of route.samples) {
      const hex = key(worldToHex(point.x, point.z, ARENA_CONFIG.hexSize))
      if (visited.at(-1) !== hex) visited.push(hex)
    }
    expect(visited).toEqual(path.map(key))
  }
  check([{ q: 0, r: 0 }])
})

it('leaves one-hex moves identical in both styles', () => {
  const path = [{ q: 0, r: 0 }, { q: 1, r: 0 }]
  expect(build(path, 'sweeping')).toEqual(build(path, 'classic'))
})
