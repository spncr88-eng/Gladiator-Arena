import { HERO } from './playerBoardLab/heroLayout'
import { ARENA_BOARD_SCALE } from './characterMatLayout'
import { DICE_STATION_FRAME } from './TableDiceStation'
// A declared comparison convention, not a universal manufacturer's specification.
export const STANDARD_D8_FACE_MM = 16
export const WORLD_UNITS_PER_MM = HERO.unitsPerMm * ARENA_BOARD_SCALE
export const BOARD_D8_TIP_WORLD = HERO.diceDiameter * ARENA_BOARD_SCALE
export const TRAY_D8_TIP_WORLD = .84 * DICE_STATION_FRAME.scale
export const STANDARD_D8_TIP_WORLD = STANDARD_D8_FACE_MM * Math.sqrt(3) * WORLD_UNITS_PER_MM
export const tipToFaceMm = (worldTip: number) => worldTip / Math.sqrt(3) / WORLD_UNITS_PER_MM
