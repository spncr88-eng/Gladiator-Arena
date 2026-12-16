import { describe, expect, it } from 'vitest'
import { CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { TABLE } from './TableSurface'
import { ARENA_BOARD_SCALE } from './characterMatLayout'
import { DICE_STATION_FRAME } from './TableDiceStation'
import { initialResourceCubes, RESOURCE_CUBE, RESOURCE_SLOTS, resourceCubeDrop } from './resourceCubeLayout'

const full = { A: {stamina:10,focus:10}, B: {stamina:10,focus:10}, C: {stamina:10,focus:10}, D: {stamina:10,focus:10} }

describe('manual resource cube placement', () => {
  it('starts ten cubes of each kind per sheet, fitting the illustrated square wells', () => {
    const cubes = initialResourceCubes(full)
    expect(cubes).toHaveLength(80)
    for (const player of Object.keys(CHARACTER_MAT_PLACEMENTS)) for (const kind of ['stamina', 'focus']) {
      expect(cubes.filter(c => c.id.startsWith(`${player}-${kind}`))).toHaveLength(10)
    }
    expect(RESOURCE_CUBE.edge).toBeLessThan(0.39 * ARENA_BOARD_SCALE)
    for (const cube of cubes) expect(resourceCubeDrop(cube, cube.position.x, cube.position.z, cubes)).toEqual(cube.position)
  })
  it('snaps to matching vacant slots across all four sheet orientations', () => {
    const cubes = initialResourceCubes(full)
    for (const slot of RESOURCE_SLOTS) {
      const cube = cubes.find(c => c.kind === slot.kind)!
      const result = resourceCubeDrop(cube, slot.x + 0.02, slot.z - 0.02, [cube])!
      expect(result.slot).toBe(slot.id)
      expect([result.x, result.z, result.surfaceY, result.yaw]).toEqual([slot.x, slot.z, slot.surfaceY, slot.yaw])
    }
  })
  it('rejects occupied slots and the wrong resource row without mutating any cube', () => {
    const cubes = initialResourceCubes(full), before = structuredClone(cubes)
    for (const id of ['A-stamina-1', 'A-focus-0']) {
      const target = cubes.find(c => c.id === id)!
      expect(resourceCubeDrop(cubes[0], target.position.x, target.position.z, cubes)).toBeNull()
    }
    expect(cubes).toEqual(before)
  })
  it('allows table parking and rejects stacking, arena, tray and off-table drops', () => {
    const cubes = initialResourceCubes(full), cube = cubes[0]
    const parked = resourceCubeDrop(cube, -11, 6, cubes)!
    expect(parked).toEqual({ x: -11, z: 6, surfaceY: TABLE.topY, yaw: 0, slot: null })
    const parkedCube = { ...cube, position: parked }
    expect(resourceCubeDrop(cubes[1], -11, 6, [parkedCube, cubes[1]])).toBeNull()
    const [trayX, , trayZ] = DICE_STATION_FRAME.origin
    for (const [x, z] of [[0, 0], [8.8, 0], [TABLE.width / 2, 6], [-6, -TABLE.depth / 2], [trayX, trayZ], [NaN, 4]]) {
      expect(resourceCubeDrop(cube, x, z, cubes)).toBeNull()
    }
  })
})

it('snaps cubes generously into a free green slot without taking an occupied slot',()=>{
  const cubes=initialResourceCubes(full),cube=cubes.find(c=>c.id==='D-stamina-0')!,slot=RESOURCE_SLOTS.find(s=>s.id===cube.id)!
  const drop=resourceCubeDrop(cube,slot.x-.14,slot.z,cubes,'D')!
  expect(drop.slot).toBe(slot.id);expect(drop.x).toBe(slot.x);expect(drop.z).toBe(slot.z)
  const other=cubes.find(c=>c.id==='A-stamina-0')!
  expect(resourceCubeDrop(other,slot.x,slot.z,cubes,'D')).toBeNull()
})
