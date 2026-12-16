import { expect, it } from 'vitest'
import { createInitialState } from '../../rules/state'
import { besideFightersTrayPlace, clearLinkedTrayPlace, linkedTrayPlaceClear, openingLinkedTrayPlace } from './linkedTrayPlacement'
import { WALL_INNER_RADIUS } from './arenaSandRing'
import { linkedTrayPairKey } from '../../rules/combatTrayGlide'

it('aligns the pair with the attack line, one hex from the near rim, even when the attacker swaps', () => {
  const game = createInitialState(2), [a, b] = game.gladiators
  a.tabletopPosition = { x: .6, z: .8 }
  b.tabletopPosition = { x: -.6, z: -.8 }
  for (const side of [1, -1]) {
    const place = besideFightersTrayPlace(game, side === 1 ? a.id : b.id, side === 1 ? b.id : a.id)!
    const yaw = place.yaw - side * Math.PI / 2
    expect(Math.sin(yaw)).toBeCloseTo(side * .6)
    expect(Math.cos(yaw)).toBeCloseTo(side * .8)
    expect(place.x).toBeCloseTo(-side * .8 * (1.76 + Math.sqrt(3)))
    expect(place.z).toBeCloseTo(side * .6 * (1.76 + Math.sqrt(3)))
    expect(place.lowered).toBe(true)
  }
})

it('switches sides for a third miniature and shifts inward if both ideal spots hit the wall', () => {
  const game = createInitialState(3), [a, b, c] = game.gladiators
  a.tabletopPosition = { x: 0, z: 1 }
  b.tabletopPosition = { x: 0, z: -1 }
  c.tabletopPosition = { x: -3.5, z: 0 }
  expect(besideFightersTrayPlace(game, a.id, b.id)!.x).toBeCloseTo(1.76 + Math.sqrt(3))
  a.tabletopPosition.z = 6.5
  b.tabletopPosition.z = 4.75
  const place = besideFightersTrayPlace(game, a.id, b.id)!
  expect(Math.hypot(Math.abs(place.x) + 1.76, Math.abs(place.z) + 2.56)).toBeLessThan(WALL_INNER_RADIUS)
  expect(linkedTrayPlaceClear(place, -Math.PI / 2, game.gladiators.map(g => ({ ...g.tabletopPosition!, radius: .5 })))).toBe(true)
})

it('checks both trays, the seam and rounded clearance at the corners, including rotation', () => {
  const pose = { x: 0, z: 0, yaw: 0 }
  for (const [x, z] of [[0, 2], [0, -2], [0, 0], [2.1, 2.9]]) {
    expect(linkedTrayPlaceClear(pose, 0, [{ x, z, radius: .58 }])).toBe(false)
  }
  expect(linkedTrayPlaceClear(pose, 0, [{ x: 2.3, z: 3.1, radius: .58 }])).toBe(true)
  expect(linkedTrayPlaceClear(pose, 0, [{ x: 2.5, z: 0, radius: .1 }])).toBe(true)
  expect(linkedTrayPlaceClear({ ...pose, yaw: Math.PI / 2 }, 0, [{ x: 2.5, z: 0, radius: .1 }])).toBe(false)
})

it('keeps a clear saved position exactly and searches nearby without moving any gladiators', () => {
  const saved = { x: 1.13, z: -.72, yaw: .4 }
  expect(clearLinkedTrayPlace(saved, .3, [])).toEqual(saved)
  expect(clearLinkedTrayPlace({ x: 9, z: -8, yaw: .7 }, .3, [])).toEqual({ x: 9, z: -8, yaw: .7 })
  const obstacles = [{ x: saved.x, z: saved.z, radius: .58 }, { x: -3, z: 2, radius: .58 }]
  const before = structuredClone(obstacles)
  const safe = clearLinkedTrayPlace(saved, .3, obstacles)!
  expect(safe).not.toEqual(saved)
  expect(safe.yaw).toBe(saved.yaw)
  expect(Math.abs(safe.x)).toBeLessThanOrEqual(6)
  expect(Math.abs(safe.z)).toBeLessThanOrEqual(6)
  expect(linkedTrayPlaceClear(safe, .3, obstacles)).toBe(true)
  expect(obstacles).toEqual(before)
  expect(clearLinkedTrayPlace(saved, 0, [{ x: 0, z: 0, radius: 100 }])).toBeNull()
})

it('uses physical off-grid positions and shares memory keys when attacker and defender swap', () => {
  const game = createInitialState(2), [a, b] = game.gladiators
  a.tabletopPosition = { x: 12, z: 0 }; b.tabletopPosition = { x: -12, z: 0 }
  const saved = { x: 1, z: 1, yaw: .2 }
  expect(openingLinkedTrayPlace(game, a.id, b.id, saved)).toEqual(saved)
  // The hex is still elsewhere: collision follows the visible off-grid miniature.
  a.tabletopPosition = { x: 1, z: 1 }
  expect(openingLinkedTrayPlace(game, a.id, b.id, saved)).not.toEqual(saved)
  expect(openingLinkedTrayPlace(game, a.id, b.id, { ...saved, lowered: true })?.lowered).toBe(true)
  expect(linkedTrayPairKey(game, a.id, b.id)).toBe(linkedTrayPairKey(game, b.id, a.id))
  expect(openingLinkedTrayPlace(game, a.id, b.id, { x: NaN, z: Infinity, yaw: 0 })).not.toBeNull()
})
