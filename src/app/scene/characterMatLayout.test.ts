import { describe, expect, it } from 'vitest'
import { CHARACTER_MAT as MAT, CHARACTER_MAT_PLACEMENTS, CHARACTER_MAT_SLOTS, characterMatPoint, type MatPlayer } from './characterMatLayout'
import { TABLE } from './TableSurface'
import { DICE_STATION_FRAME } from './TableDiceStation'
import { TRAY } from '../dice/trayFrame'
import { ARENA_CONFIG } from '../../data'

describe('character mat placement contract', () => {
  it('provides the wells shown on the approved ripple board for future separate pieces', () => {
    const counts = { attack: 10, power: 10, mastery: 10, gladiator: 10, defense: 10,
      reactions: 4, stamina: 10, focus: 10 } as const
    for (const key of Object.keys(counts) as (keyof typeof counts)[]) {
      expect(CHARACTER_MAT_SLOTS[key]).toHaveLength(counts[key])
    }
  })
  it('fits four boards on the square tabletop outside the arena and dice tray', () => {
    expect(TABLE.width).toBe(TABLE.depth)
    expect(Object.values(CHARACTER_MAT_PLACEMENTS).map(p => p.accent).sort())
      .toEqual(['blue', 'green', 'red', 'yellow'])
    const arenaRadius = ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 2.2
    for (const placement of Object.values(CHARACTER_MAT_PLACEMENTS)) {
      const c = Math.abs(Math.cos(placement.yaw)), s = Math.abs(Math.sin(placement.yaw))
      const halfX = c * (MAT.width / 2 + MAT.rim) + s * (MAT.depth / 2 + MAT.rim)
      const halfZ = s * (MAT.width / 2 + MAT.rim) + c * (MAT.depth / 2 + MAT.rim)
      expect(Math.abs(placement.x) + halfX).toBeLessThan(TABLE.width / 2)
      expect(Math.abs(placement.z) + halfZ).toBeLessThan(TABLE.depth / 2)
      const nearestX = Math.max(0, Math.abs(placement.x) - halfX)
      const nearestZ = Math.max(0, Math.abs(placement.z) - halfZ)
      expect(Math.hypot(nearestX, nearestZ)).toBeGreaterThan(arenaRadius)
      const [trayX,,trayZ] = DICE_STATION_FRAME.origin
      const separateX = Math.abs(placement.x - trayX) > halfX + TRAY.halfW * DICE_STATION_FRAME.scale
      const separateZ = Math.abs(placement.z - trayZ) > halfZ + TRAY.halfD * DICE_STATION_FRAME.scale
      expect(separateX || separateZ).toBe(true)
    }
  })
  it('places every artwork slot on the mat face and preserves the image aspect', () => {
    expect(MAT.width / MAT.depth).toBeCloseTo(MAT.imageWidth / MAT.imageHeight, 12)
    for (const player of Object.keys(CHARACTER_MAT_PLACEMENTS) as MatPlayer[]) {
      const placement = CHARACTER_MAT_PLACEMENTS[player]
      for (const slots of Object.values(CHARACTER_MAT_SLOTS)) for (const pixel of slots) {
        const [x,y,z] = characterMatPoint(player,pixel)
        const dx = x - placement.x, dz = z - placement.z
        const c = Math.cos(placement.yaw), s = Math.sin(placement.yaw)
        expect(Math.abs(c * dx - s * dz)).toBeLessThan(MAT.width/2)
        expect(Math.abs(s * dx + c * dz)).toBeLessThan(MAT.depth/2)
        expect(y).toBe(MAT.surfaceY)
      }
    }
  })
  it('faces each sheet toward its player outside the table', () => {
    const bottom = [MAT.imageWidth / 2, MAT.imageHeight] as const
    expect(characterMatPoint('A',bottom)[0]).toBeLessThan(CHARACTER_MAT_PLACEMENTS.A.x)
    expect(characterMatPoint('B',bottom)[0]).toBeGreaterThan(CHARACTER_MAT_PLACEMENTS.B.x)
    expect(characterMatPoint('C',bottom)[2]).toBeLessThan(CHARACTER_MAT_PLACEMENTS.C.z)
    expect(characterMatPoint('D',bottom)[2]).toBeGreaterThan(CHARACTER_MAT_PLACEMENTS.D.z)
  })
})
