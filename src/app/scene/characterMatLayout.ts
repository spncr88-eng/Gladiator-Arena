import { TABLE } from './TableSurface'

/** Presentation coordinates only; these slots do not assign inventory or rules. */
export const CHARACTER_MAT = {
  width: 5.4,
  depth: 3.6,
  thickness: 0.05,
  rim: 0.025,
  imageWidth: 1536,
  imageHeight: 1024,
  surfaceY: TABLE.topY + 0.051,
} as const

export const CHARACTER_MAT_PLACEMENTS = {
  A: { x: -10.8, z: -0.8, yaw: -Math.PI / 2, accent: 'red' },
  B: { x: 10.8, z: -0.8, yaw: Math.PI / 2, accent: 'blue' },
  C: { x: 0, z: -10.8, yaw: Math.PI, accent: 'green' },
  D: { x: 0, z: 10.8, yaw: 0, accent: 'yellow' },
} as const

export type MatPlayer = keyof typeof CHARACTER_MAT_PLACEMENTS

/** Source-image pixel centers. Future visual pieces can share this contract. */
const diceColumns = [1040, 1096, 1152, 1208, 1264, 1320, 1376, 1432]
const row = (y: number) => diceColumns.map(x => [x, y] as const)
export const CHARACTER_MAT_SLOTS = {
  attack: row(270),
  mastery: row(460),
  gladiator: row(650),
  defense: row(840),
  stamina: [110, 158, 206, 254, 302, 350].map(x => [x, 885] as const),
  focus: [460, 508, 556, 604, 652, 700].map(x => [x, 885] as const),
  portrait: [[192, 493]] as const,
  helmet: [[535, 288]] as const,
  shield: [[397, 480]] as const,
  cuirass: [[535, 480]] as const,
  weapon: [[672, 480]] as const,
  greaves: [[535, 662]] as const,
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
