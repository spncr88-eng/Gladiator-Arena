import { BLACK_BOARD, blackCards, blackDiePositions, blackReactions } from './blackPlayerBoard/layout'
import { PLAYER_COLORS } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { createHeroLayout, cubePositions, HERO } from './playerBoardLab/heroLayout'
// Matches Asset Studio's original-board-130 preview: uniform scale, original layout.
export const ORIGINAL_ARENA_BOARD_SCALE = 0.42
export const ARENA_BOARD_SCALE = ORIGINAL_ARENA_BOARD_SCALE * 1.3
// Preserve the inner edge's arena clearance while the board grows outward.
const BOARD_DISTANCE = 10.8 + BLACK_BOARD.depth * (ARENA_BOARD_SCALE - ORIGINAL_ARENA_BOARD_SCALE) / 2

/** Presentation coordinates only; these slots do not assign inventory or rules. */
export const CHARACTER_MAT = {
  width: BLACK_BOARD.width * ARENA_BOARD_SCALE, depth: BLACK_BOARD.depth * ARENA_BOARD_SCALE,
  thickness: HERO.topY * ARENA_BOARD_SCALE, rim: 0.025,
  imageWidth: BLACK_BOARD.width, imageHeight: BLACK_BOARD.depth,
  surfaceY: TABLE.topY + HERO.trayFloorY * ARENA_BOARD_SCALE,
} as const
export const CHARACTER_MAT_PLACEMENTS = {
  A: { x: -BOARD_DISTANCE, z: -0.8, yaw: -Math.PI / 2, accent: PLAYER_COLORS.A },
  B: { x: BOARD_DISTANCE, z: -0.8, yaw: Math.PI / 2, accent: PLAYER_COLORS.B },
  C: { x: 0, z: -BOARD_DISTANCE, yaw: Math.PI, accent: PLAYER_COLORS.C },
  D: { x: 0, z: BOARD_DISTANCE, yaw: 0, accent: PLAYER_COLORS.D },
} as const

export type MatPlayer = keyof typeof CHARACTER_MAT_PLACEMENTS

/** Local board coordinates mapped to the existing placement helper. */
const layout = createHeroLayout({ width: 12.6, depth: 8.2 })
const point = ({ x, z }: { x: number; z: number }): readonly [number, number] => [x + BLACK_BOARD.width/2, z + BLACK_BOARD.depth/2]
const track = (id: string) => layout.tracks.find(t => t.id === id)!
const card = (id: string) => [point(blackCards.find(c => c.id === id)!)]
export const CHARACTER_MAT_SLOTS = {
  attack: blackDiePositions({id:'attack'}).map(point), power: blackDiePositions({id:'power'}).map(point),
  mastery: blackDiePositions({id:'mastery'}).map(point), gladiator: blackDiePositions({id:'gladiator'}).map(point),
  defense: blackDiePositions({id:'defense'}).map(point), reactions: blackReactions.map(point),
  stamina: cubePositions(track('stamina')).map(point), focus: cubePositions(track('focus')).map(point),
  portrait: card('gladiator'), helmet: card('helmet'), shield: card('shield'),
  cuirass: card('cuirass'), weapon: card('weapon'), greaves: card('greaves'),
} as const
/** Pixel location -> world surface contact. Add a piece's own half-height above it.
 * This is a placement helper, not a physics collider or a gameplay drop target.
 */
export function characterMatPoint(player: MatPlayer, pixel: readonly [number, number]): [number, number, number] {
  const placement = CHARACTER_MAT_PLACEMENTS[player]
  const x = (pixel[0] / CHARACTER_MAT.imageWidth - 0.5) * CHARACTER_MAT.width
  const z = (pixel[1] / CHARACTER_MAT.imageHeight - 0.5) * CHARACTER_MAT.depth
  const c = Math.cos(placement.yaw), s = Math.sin(placement.yaw)
  return [placement.x + c * x + s * z, CHARACTER_MAT.surfaceY, placement.z - s * x + c * z]
}
