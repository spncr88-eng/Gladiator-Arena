import { TABLE } from './TableSurface'
import { MAT_ART } from './characterMatArtwork'

/** Presentation coordinates only; these slots do not assign inventory or rules. */
export const CHARACTER_MAT = {
  width: 3.6 * MAT_ART.crop.width / MAT_ART.crop.height,
  depth: 3.6,
  thickness: 0.05,
  rim: 0.025,
  imageWidth: MAT_ART.crop.width,
  imageHeight: MAT_ART.crop.height,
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
const pixel = (x: number, y: number): readonly [number, number] => [x - MAT_ART.crop.x, y - MAT_ART.crop.y]
const row = (xs: readonly number[], y: number) => xs.map(x => pixel(x, y))
const offenseColumns = [966, 1018, 1069, 1121, 1173, 1225, 1276]
export const CHARACTER_MAT_SLOTS = {
  attack: row(offenseColumns, 263),
  power: row(offenseColumns, 324),
  mastery: row(offenseColumns, 382),
  gladiator: row([888, 944, 1000, 1057, 1113, 1170], 517),
  defense: row([970, 1024, 1075, 1127, 1179, 1230, 1282], 661),
  reactions: row([978, 1076, 1172, 1267], 814),
  stamina: row([156, 196, 236, 276, 316, 356], 875),
  focus: row([440, 480, 520, 560, 600, 640], 875),
  portrait: [pixel(241, 506)],
  helmet: [pixel(530, 307)],
  shield: [pixel(418, 485)],
  cuirass: [pixel(526, 485)],
  weapon: [pixel(631, 485)],
  greaves: [pixel(529, 665)],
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
