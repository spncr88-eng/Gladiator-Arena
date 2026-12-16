import { describe, expect, it } from 'vitest'
import {
  collectTactic,
  emptyTacticsHands,
  initiationStackBounds,
  initiationStackPosition,
  returnTactics,
  tacticsCardPosition,
} from './tacticsHand'
import { CHARACTER_MAT, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import type { Player } from './tabletopEquipment'
import { TACTICS } from './playerBoardLab/tacticsCards'
import { TABLE } from './TableSurface'

describe('initiative hands', () => {
  it('only collects the current player cards and prevents duplicates', () => {
    const empty = emptyTacticsHands(),
      id = TACTICS[0].id
    expect(collectTactic(empty, 'A', 'D', id)).toBe(empty)
    const held = collectTactic(empty, 'D', 'D', id)
    expect(held.D).toEqual(TACTICS.map((c) => c.id))
    expect(held.A).toEqual([])
    expect(collectTactic(held, 'D', 'D', id)).toBe(held)
    const both = collectTactic(held, 'A', 'A', id)
    const down = returnTactics(both, 'D')
    expect(down.D).toEqual([])
    expect(down.A).toEqual(TACTICS.map((c) => c.id))
    expect(collectTactic(empty, 'D', 'D', 'unknown')).toBe(empty)
  })

  it('lays fan cards right of every board and inside the tabletop', () => {
    for (const [player, p] of Object.entries(CHARACTER_MAT_PLACEMENTS))
      for (let i = 0; i < TACTICS.length; i++) {
        const [x, z] = tacticsCardPosition(i, player as Player)
        expect(x - 0.41).toBeGreaterThan(CHARACTER_MAT.width / 2)
        for (const dx of [-0.41, 0.41])
          for (const dz of [-0.6, 0.6]) {
            expect(
              Math.abs(p.x + Math.cos(p.yaw) * (x + dx) + Math.sin(p.yaw) * (z + dz)),
            ).toBeLessThan(TABLE.width / 2)
            expect(
              Math.abs(p.z - Math.sin(p.yaw) * (x + dx) + Math.cos(p.yaw) * (z + dz)),
            ).toBeLessThan(TABLE.depth / 2)
          }
      }
  })

  it('places the initiation stack just right of the board, on-table', () => {
    const bounds = initiationStackBounds()
    expect(bounds.x - bounds.width / 2).toBeGreaterThan(CHARACTER_MAT.width / 2)
    for (let i = 0; i < TACTICS.length; i++) {
      const [x, y, z] = initiationStackPosition(i)
      expect(x).toBeCloseTo(bounds.x + i * 0.008, 5)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(Math.abs(z - bounds.z)).toBeLessThan(0.2)
      for (const [player, p] of Object.entries(CHARACTER_MAT_PLACEMENTS)) {
        void player
        expect(Math.abs(p.x + Math.cos(p.yaw) * x + Math.sin(p.yaw) * z)).toBeLessThan(TABLE.width / 2)
        expect(Math.abs(p.z - Math.sin(p.yaw) * x + Math.cos(p.yaw) * z)).toBeLessThan(TABLE.depth / 2)
      }
    }
  })
})
