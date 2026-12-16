import { describe, expect, it } from 'vitest'
import { blackCards, blackReactions, blackBoardSlot, blackDiePositions, blackLayout, BLACK_BOARD } from './layout'
import { boardSlot } from '../tabletopSlots'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from '../characterMatLayout'
import { TABLE } from '../TableSurface'
import sockets from './all-sockets-fit.json'

describe('black player board live placement', () => {
  it('keeps all ten inventory entries while matching the seven measured sockets in every row', () => {
    blackLayout.tracks.forEach((track, row) => {
      const positions = blackDiePositions(track)
      expect(positions).toHaveLength(10)
      sockets.sockets.filter(socket => socket.row === row).forEach((socket, index) => {
        expect(positions[index].x).toBe(socket.centerXZ[0])
        expect(positions[index].z).toBe(socket.centerXZ[1])
      })
      expect(new Set(positions.map(p => `${p.x},${p.z}`)).size).toBe(10)
    })
  })
  it('places cards inside the board and uses the same positions for rendered cards and game snap targets', () => {
    const entries = [...blackCards.map(card => ({ id: card.id, card })), ...blackReactions.map((card, i) => ({ id: `reaction-${i}`, card }))]
    for (const { id, card } of entries) {
      expect(Math.abs(card.x) + card.width / 2).toBeLessThan(BLACK_BOARD.width / 2)
      expect(Math.abs(card.z) + card.depth / 2).toBeLessThan(BLACK_BOARD.depth / 2)
      expect(blackBoardSlot(id)).toEqual(card)
      for (const player of ['A', 'B', 'C', 'D'] as const) {
        const world = boardSlot(player, id)!, mat = CHARACTER_MAT_PLACEMENTS[player]
        const dx = world.x - mat.x, dz = world.z - mat.z
        expect((Math.cos(mat.yaw) * dx - Math.sin(mat.yaw) * dz) / ARENA_BOARD_SCALE).toBeCloseTo(card.x)
        expect((Math.sin(mat.yaw) * dx + Math.cos(mat.yaw) * dz) / ARENA_BOARD_SCALE).toBeCloseTo(card.z)
        expect(world.y).toBeCloseTo(TABLE.topY + card.y * ARENA_BOARD_SCALE)
      }
    }
  })
})
