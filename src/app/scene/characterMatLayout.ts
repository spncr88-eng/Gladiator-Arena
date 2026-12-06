import { PLAYER_COLORS } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { createHeroLayout, cubePositions, diePositions, reactionSlots, HERO } from './playerBoardLab/heroLayout'
export const ARENA_BOARD_SCALE = 0.42

/** Presentation coordinates only; these slots do not assign inventory or rules. */
export const CHARACTER_MAT = {
  width: 12.6 * ARENA_BOARD_SCALE, depth: 8.2 * ARENA_BOARD_SCALE,
  thickness: HERO.topY * ARENA_BOARD_SCALE, rim: 0.025,
  imageWidth: 12.6, imageHeight: 8.2,
  surfaceY: TABLE.topY + HERO.trayFloorY * ARENA_BOARD_SCALE,
} as const
export const CHARACTER_MAT_PLACEMENTS = {
  A: { x: -10.8, z: -0.8, yaw: -Math.PI / 2, accent: PLAYER_COLORS.A },
  B: { x: 10.8, z: -0.8, yaw: Math.PI / 2, accent: PLAYER_COLORS.B },
  C: { x: 0, z: -10.8, yaw: Math.PI, accent: PLAYER_COLORS.C },
  D: { x: 0, z: 10.8, yaw: 0, accent: PLAYER_COLORS.D },
} as const

export type MatPlayer = keyof typeof CHARACTER_MAT_PLACEMENTS

/** Local board coordinates mapped to the existing placement helper. */
const layout = createHeroLayout({ width: 12.6, depth: 8.2 })
const point = ({ x, z }: { x: number; z: number }): readonly [number, number] => [x + 6.3, z + 4.1]
const track = (id: string) => layout.tracks.find(t => t.id === id)!
const card = (id: string) => [point(layout.cards.find(c => c.id === id)!)]
export const CHARACTER_MAT_SLOTS = {
  attack: diePositions(track('attack')).map(point), power: diePositions(track('power')).map(point),
  mastery: diePositions(track('mastery')).map(point), gladiator: diePositions(track('gladiator')).map(point),
  defense: diePositions(track('defense')).map(point), reactions: reactionSlots(layout.reactions).map(point),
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
