import { ARENA_CONFIG, type TeamId } from '../../data'
import { DEFAULT_FLOATING_TRAY, glowHexForGladiator, type FloatingTrayParams } from '../dice/floatingTray'
import { TILE_METRICS, tileSurfaceY } from './beveledHexGeometry'
import { CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import { TABLE } from './TableSurface'
import { ATTACK_TRAY_SCALE } from '../../data/tabletopDimensions'
export { ATTACK_TRAY_SCALE } from '../../data/tabletopDimensions'

/**
 * The preview tray sits just above a bare floor. Over the arena it needs
 * extra lift so the body clears the miniatures and reads as hovering.
 */
export const ATTACK_TRAY_FLOAT_HEIGHT = 2.15

/** How the attack tray sits once X has set it on the stone. */
export const ATTACK_TRAY_REST = 0.02

/** Gentle vertical drift so the tray keeps hovering while the target is aimed. */
export const ATTACK_TRAY_BOB = 0.07

/** Slide toward that player's sheet, still short of leaving the stones. */
export const ATTACK_TRAY_TOWARD_BOARD = 1.7

/** Slide to the player's right as they look in from their sheet. */
export const ATTACK_TRAY_TO_THE_RIGHT = 2.4

/** Tray center stays over the hex field. */
export const ATTACK_TRAY_ARENA_LIMIT = ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 1.15

export type AttackTrayAnchor = {
  x: number
  y: number
  z: number
  glowColor: string
  floatHeight: number
}

function seatDirection(team: TeamId): { x: number; z: number } {
  const mat = team in CHARACTER_MAT_PLACEMENTS
    ? CHARACTER_MAT_PLACEMENTS[team as MatPlayer]
    : CHARACTER_MAT_PLACEMENTS.D
  const length = Math.hypot(mat.x, mat.z) || 1
  return { x: mat.x / length, z: mat.z / length }
}

function clampRadius(x: number, z: number, limit: number): { x: number; z: number } {
  const distance = Math.hypot(x, z)
  if (distance <= limit || distance === 0) return { x, z }
  const scale = limit / distance
  return { x: x * scale, z: z * scale }
}

/**
 * First placement: beside the attacker, toward their sheet and to their right,
 * so the tray is off the miniature but still over the arena.
 */
export function attackTrayAnchor(
  team: TeamId,
  gladiatorX: number,
  gladiatorZ: number,
): AttackTrayAnchor {
  const towardBoard = seatDirection(team)
  const look = { x: -towardBoard.x, z: -towardBoard.z }
  const right = { x: -look.z, z: look.x }
  const parked = clampRadius(
    gladiatorX + towardBoard.x * ATTACK_TRAY_TOWARD_BOARD + right.x * ATTACK_TRAY_TO_THE_RIGHT,
    gladiatorZ + towardBoard.z * ATTACK_TRAY_TOWARD_BOARD + right.z * ATTACK_TRAY_TO_THE_RIGHT,
    ATTACK_TRAY_ARENA_LIMIT,
  )
  return {
    x: parked.x,
    y: tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS),
    z: parked.z,
    glowColor: glowHexForGladiator(team),
    floatHeight: ATTACK_TRAY_FLOAT_HEIGHT,
  }
}

/** Footprint for the tray that appears over an attack. */
export function attackTrayParams(glowColor: string): Partial<FloatingTrayParams> {
  const tray = DEFAULT_FLOATING_TRAY
  return {
    width: tray.width * ATTACK_TRAY_SCALE,
    depth: tray.depth * ATTACK_TRAY_SCALE,
    wallHeight: tray.wallHeight * ATTACK_TRAY_SCALE,
    wallThickness: tray.wallThickness * ATTACK_TRAY_SCALE,
    cornerChamfer: tray.cornerChamfer * ATTACK_TRAY_SCALE,
    rimSize: tray.rimSize * ATTACK_TRAY_SCALE,
    floatHeight: ATTACK_TRAY_FLOAT_HEIGHT,
    glowColor,
  }
}

/** X sets a hovering tray on the board, and lifts a landed tray back up. */
export function toggleTrayLift(lift: number): 0 | 1 {
  return lift > 0.5 ? 0 : 1
}

/** Close enough to the hover height that a return can leave. */
export const TRAY_RETURN_LIFT_READY = 0.98

/** A tray on the stone, or still climbing, rises fully before it flies home. */
export function trayMustRiseBeforeReturn(lift: number, target: number): boolean {
  return target <= 0.5 || lift < TRAY_RETURN_LIFT_READY
}

/** Horizontal slide stays on the table. Height is not part of the drag. */
export function clampTraySlide(x: number, z: number): { x: number; z: number } {
  const limit = TABLE.width / 2 - 2.4
  return {
    x: Math.max(-limit, Math.min(limit, x)),
    z: Math.max(-limit, Math.min(limit, z)),
  }
}
