import { describe, expect, it } from 'vitest'
import { CHARACTER_MAT as MAT, CHARACTER_MAT_PLACEMENTS, CHARACTER_MAT_SLOTS, characterMatPoint, type MatPlayer } from './characterMatLayout'
import { TABLE } from './TableSurface'
import { DICE_STATION_FRAME } from './TableDiceStation'
import { TRAY } from '../dice/trayFrame'
import { ARENA_CONFIG } from '../../data'

describe('character mat placement contract', () => {
  it('fits both boards on the existing tabletop outside the arena and dice tray', () => {
    const arenaRadius = ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 2.2
    for (const placement of Object.values(CHARACTER_MAT_PLACEMENTS)) {
      // Mats are quarter-turned: their depth runs along world X.
      const halfX = MAT.depth / 2 + MAT.rim, halfZ = MAT.width / 2 + MAT.rim
      expect(Math.abs(placement.x) + halfX).toBeLessThan(TABLE.width / 2)
      expect(Math.abs(placement.z) + halfZ).toBeLessThan(TABLE.depth / 2)
      expect(Math.abs(placement.x) - halfX).toBeGreaterThan(arenaRadius)
      const [trayX,,trayZ] = DICE_STATION_FRAME.origin
      const separateX = Math.abs(placement.x - trayX) > halfX + TRAY.halfW * DICE_STATION_FRAME.scale
      const separateZ = Math.abs(placement.z - trayZ) > halfZ + TRAY.halfD * DICE_STATION_FRAME.scale
      expect(separateX || separateZ).toBe(true)
    }
  })
  it('places every artwork slot on the mat face and preserves the image aspect', () => {
    expect(MAT.width / MAT.depth).toBe(MAT.imageWidth / MAT.imageHeight)
    for (const player of ['A','B'] as MatPlayer[]) {
      const placement = CHARACTER_MAT_PLACEMENTS[player]
      for (const slots of Object.values(CHARACTER_MAT_SLOTS)) for (const pixel of slots) {
        const [x,y,z] = characterMatPoint(player,pixel)
        expect(Math.abs(x-placement.x)).toBeLessThan(MAT.depth/2)
        expect(Math.abs(z-placement.z)).toBeLessThan(MAT.width/2)
        expect(y).toBe(MAT.surfaceY)
      }
    }
  })
  it('faces each sheet toward its player outside the table', () => {
    expect(characterMatPoint('A',[768,1024])[0]).toBeLessThan(CHARACTER_MAT_PLACEMENTS.A.x)
    expect(characterMatPoint('B',[768,1024])[0]).toBeGreaterThan(CHARACTER_MAT_PLACEMENTS.B.x)
  })
})
