import { describe, expect, it } from 'vitest'
import { CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { DICE_SIZE_REFERENCE_POS } from './D8SizeComparison'
import {
  playerTableTrayClearsBoard,
  playerTableTrayPlaces,
  playerTableTrayStaysOnTable,
} from './playerTableTrayLayout'

describe('player table trays', () => {
  const places = playerTableTrayPlaces()

  it('sets one tray to the right of each board', () => {
    expect(places.map((place) => place.player)).toEqual(['A', 'B', 'C', 'D'])
    const byPlayer = Object.fromEntries(places.map((place) => [place.player, place]))
    expect(byPlayer.A.z).toBeGreaterThan(CHARACTER_MAT_PLACEMENTS.A.z)
    expect(byPlayer.B.z).toBeLessThan(CHARACTER_MAT_PLACEMENTS.B.z)
    expect(byPlayer.C.x).toBeLessThan(CHARACTER_MAT_PLACEMENTS.C.x)
    expect(byPlayer.D.x).toBeGreaterThan(CHARACTER_MAT_PLACEMENTS.D.x)
  })

  it('turns with the board so the long side stays along the edge', () => {
    for (const place of places) {
      const seat = CHARACTER_MAT_PLACEMENTS[place.player]
      expect(place.yaw).toBeCloseTo(seat.yaw - Math.PI / 2)
      expect(playerTableTrayClearsBoard(place)).toBe(true)
      expect(playerTableTrayStaysOnTable(place)).toBe(true)
    }
  })

  it('leaves the size comparison clear of the red tray', () => {
    const red = places.find((place) => place.player === 'A')!
    const gap = DICE_SIZE_REFERENCE_POS.z - red.z
    expect(gap).toBeGreaterThan(2)
    expect(DICE_SIZE_REFERENCE_POS.x).toBeCloseTo(red.x)
  })
})
