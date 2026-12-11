import { DEFAULT_FLOATING_TRAY, glowHexForGladiator, type FloatingTrayParams } from '../dice/floatingTray'
import { ATTACK_TRAY_SCALE } from './attackTrayHover'
import { CHARACTER_MAT, CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import { TABLE } from './TableSurface'
import { INITIATION_STACK } from './tacticsHand'

/** Clearance between the initiation stack and the tray's near wall. */
export const PLAYER_TABLE_TRAY_GAP = 0.16

/** How far the tray center sits from the board center, along the player's right. */
export function playerTableTrayOffset(): number {
  const stackOuter = INITIATION_STACK.x + INITIATION_STACK.cardWidth / 2
  const trayOutset = (DEFAULT_FLOATING_TRAY.depth * ATTACK_TRAY_SCALE) / 2
  return stackOuter + PLAYER_TABLE_TRAY_GAP + trayOutset
}

export type PlayerTableTrayPlace = {
  player: MatPlayer
  x: number
  y: number
  z: number
  yaw: number
}

/**
 * One resting tray per board, just past that player's right edge.
 * Local +X is the dice-track side, which is the player's right as they
 * look in from their sheet. The long side runs along the board.
 */
export function playerTableTrayPlaces(): PlayerTableTrayPlace[] {
  const offset = playerTableTrayOffset()
  return (Object.keys(CHARACTER_MAT_PLACEMENTS) as MatPlayer[]).map((player) => {
    const seat = CHARACTER_MAT_PLACEMENTS[player]
    const rightX = Math.cos(seat.yaw)
    const rightZ = -Math.sin(seat.yaw)
    return {
      player,
      x: seat.x + rightX * offset,
      y: TABLE.topY,
      z: seat.z + rightZ * offset,
      yaw: seat.yaw - Math.PI / 2,
    }
  })
}

export function playerTableTrayParams(player: MatPlayer): Partial<FloatingTrayParams> {
  const tray = DEFAULT_FLOATING_TRAY
  const scale = ATTACK_TRAY_SCALE
  return {
    width: tray.width * scale,
    depth: tray.depth * scale,
    wallHeight: tray.wallHeight * scale,
    wallThickness: tray.wallThickness * scale,
    cornerChamfer: tray.cornerChamfer * scale,
    rimSize: tray.rimSize * scale,
    floatHeight: 0.03,
    underglowIntensity: 0.4,
    glowColor: glowHexForGladiator(player),
  }
}

/** World half-extents of a seated tray (long side along the board edge). */
export function playerTableTrayHalfExtents(): { alongRight: number; alongEdge: number } {
  return {
    alongRight: (DEFAULT_FLOATING_TRAY.depth * ATTACK_TRAY_SCALE) / 2,
    alongEdge: (DEFAULT_FLOATING_TRAY.width * ATTACK_TRAY_SCALE) / 2,
  }
}

export function playerTableTrayStaysOnTable(place: PlayerTableTrayPlace): boolean {
  const { alongRight, alongEdge } = playerTableTrayHalfExtents()
  const seat = CHARACTER_MAT_PLACEMENTS[place.player]
  const rightX = Math.cos(seat.yaw)
  const rightZ = -Math.sin(seat.yaw)
  const edgeX = -rightZ
  const edgeZ = rightX
  const reachX = Math.abs(rightX) * alongRight + Math.abs(edgeX) * alongEdge
  const reachZ = Math.abs(rightZ) * alongRight + Math.abs(edgeZ) * alongEdge
  const limit = TABLE.width / 2 - 0.2
  return Math.abs(place.x) + reachX <= limit && Math.abs(place.z) + reachZ <= limit
}

/** The tray's near wall is past the board and past the initiation stack. */
export function playerTableTrayClearsBoard(place: PlayerTableTrayPlace): boolean {
  const seat = CHARACTER_MAT_PLACEMENTS[place.player]
  const along = Math.hypot(place.x - seat.x, place.z - seat.z)
  const near = along - playerTableTrayHalfExtents().alongRight
  const stackOuter = INITIATION_STACK.x + INITIATION_STACK.cardWidth / 2
  return near > CHARACTER_MAT.width / 2 && near >= stackOuter + PLAYER_TABLE_TRAY_GAP - 1e-6
}
