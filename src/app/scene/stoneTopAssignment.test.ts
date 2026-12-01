import { describe, expect, it } from 'vitest'
import { ARENA_CONFIG } from '../../data'
import { hexesInRadius, hexKey, hexNeighbors } from '../../rules'
import { assignStoneBoard, assignStoneTop, STONE_TEST_CLUSTER, STONE_TOP_FILES } from './stoneTopAssignment'

describe('full sandstone board', () => {
  const hexes = hexesInRadius(ARENA_CONFIG.radius)

  it('covers every existing game cell once with valid artwork and rotations', () => {
    const tiles = assignStoneBoard(hexes)
    expect(tiles).toHaveLength(61)
    expect(new Set(tiles.map(({ hex }) => hexKey(hex)))).toEqual(new Set(hexes.map(hexKey)))
    for (const tile of tiles) {
      expect(STONE_TOP_FILES[tile.textureIndex]).toBeDefined()
      expect(tile.uvSteps).toBeGreaterThanOrEqual(0)
      expect(tile.uvSteps).toBeLessThan(6)
    }
  })

  it('preserves the approved center seven when extending the floor', () => {
    const tiles = assignStoneBoard(hexes)
    for (const hex of STONE_TEST_CLUSTER) {
      const original = assignStoneTop(hex, STONE_TEST_CLUSTER.filter((n) => hexKey(n) !== hexKey(hex)))
      expect(tiles.find((tile) => hexKey(tile.hex) === hexKey(hex))).toEqual({ hex, ...original })
    }
  })

  it('avoids identical neighboring textures and remains stable across enumeration order', () => {
    const tiles = assignStoneBoard(hexes)
    const byHex = new Map(tiles.map((tile) => [hexKey(tile.hex), tile]))
    for (const tile of tiles) {
      for (const neighbor of hexNeighbors(tile.hex)) {
        const other = byHex.get(hexKey(neighbor))
        if (other) expect(other.textureIndex).not.toBe(tile.textureIndex)
      }
    }
    for (const tile of assignStoneBoard([...hexes].reverse())) {
      expect(tile).toEqual(byHex.get(hexKey(tile.hex)))
    }
  })
})
