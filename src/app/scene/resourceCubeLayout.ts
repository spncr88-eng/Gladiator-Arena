import { ARENA_CONFIG } from '../../data'
import { TABLE } from './TableSurface'
import { DICE_STATION_FRAME } from './TableDiceStation'
import { TRAY } from '../dice/trayFrame'
import { CHARACTER_MAT as MAT, CHARACTER_MAT_PLACEMENTS, CHARACTER_MAT_SLOTS, characterMatPoint, type MatPlayer } from './characterMatLayout'

export type ResourceKind = 'stamina' | 'focus'
export type CubePosition = { x: number; z: number; surfaceY: number; yaw: number; slot: string | null }
export type ResourceCube = { id: string; kind: ResourceKind; position: CubePosition }
export const RESOURCE_CUBE = { edge: 0.115, bevel: 0.006, snapRadius: 0.1, lift: 0.1 } as const

export const RESOURCE_SLOTS = (Object.keys(CHARACTER_MAT_PLACEMENTS) as MatPlayer[]).flatMap(player =>
  (['stamina', 'focus'] as ResourceKind[]).flatMap(kind => CHARACTER_MAT_SLOTS[kind].map((pixel, index) => {
    const [x, surfaceY, z] = characterMatPoint(player, pixel)
    return { id: `${player}-${kind}-${index}`, player, kind, x, z, surfaceY, yaw: CHARACTER_MAT_PLACEMENTS[player].yaw }
  })),
)

export type ResourceCounts = Record<MatPlayer, Record<ResourceKind, number>>
/** Instantiate only the resources available on each character sheet. */
export function initialResourceCubes(counts: ResourceCounts): ResourceCube[] {
  return RESOURCE_SLOTS.filter(slot => Number(slot.id.split('-').at(-1)) < counts[slot.player][slot.kind]).map(slot => ({
    id: slot.id, kind: slot.kind,
    position: { x: slot.x, z: slot.z, surfaceY: slot.surfaceY, yaw: slot.yaw, slot: slot.id },
  }))
}

export function cubeSurface(x: number, z: number): { surfaceY: number; yaw: number } {
  for (const mat of Object.values(CHARACTER_MAT_PLACEMENTS)) {
    const c = Math.cos(mat.yaw), s = Math.sin(mat.yaw)
    const dx = x - mat.x, dz = z - mat.z
    if (Math.abs(c * dx - s * dz) <= MAT.width / 2 + MAT.rim + RESOURCE_CUBE.edge / 2 &&
        Math.abs(s * dx + c * dz) <= MAT.depth / 2 + MAT.rim + RESOURCE_CUBE.edge / 2) {
      return { surfaceY: MAT.surfaceY, yaw: mat.yaw }
    }
  }
  return { surfaceY: TABLE.topY, yaw: 0 }
}

/** Invalid or occupied targets return null, so the caller retains the last placement. */
export function resourceCubeDrop(cube: ResourceCube, x: number, z: number, cubes: readonly ResourceCube[], player?: MatPlayer): CubePosition | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null
  const half = RESOURCE_CUBE.edge / 2
  if (Math.abs(x) > TABLE.width / 2 - half - 0.025 || Math.abs(z) > TABLE.depth / 2 - half - 0.025) return null
  const arenaRadius = ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 2.2
  if (Math.hypot(x, z) < arenaRadius + half * Math.SQRT2) return null
  const [trayX, , trayZ] = DICE_STATION_FRAME.origin
  if (Math.abs(x - trayX) < TRAY.halfW * DICE_STATION_FRAME.scale + half + 0.12 &&
      Math.abs(z - trayZ) < TRAY.halfD * DICE_STATION_FRAME.scale + half + 0.12) return null

  const available = player ? RESOURCE_SLOTS.filter(slot=>slot.player===player&&slot.kind===cube.kind&&!cubes.some(other=>other.id!==cube.id&&other.position.slot===slot.id)) : RESOURCE_SLOTS
  const nearest = (available.length ? available : RESOURCE_SLOTS).reduce((best, slot) =>
    Math.hypot(x - slot.x, z - slot.z) < Math.hypot(x - best.x, z - best.z) ? slot : best)
  let result: CubePosition
  if (Math.hypot(x - nearest.x, z - nearest.z) <= (player ? 0.19 : RESOURCE_CUBE.snapRadius) && (!player || available.length > 0)) {
    if (nearest.kind !== cube.kind) return null
    result = { x: nearest.x, z: nearest.z, surfaceY: nearest.surfaceY, yaw: nearest.yaw, slot: nearest.id }
  } else {
    result = { x, z, ...cubeSurface(x, z), slot: null }
  }
  if (cubes.some(other => other.id !== cube.id &&
    Math.abs(other.position.x - result.x) < RESOURCE_CUBE.edge + 0.008 &&
    Math.abs(other.position.z - result.z) < RESOURCE_CUBE.edge + 0.008)) return null
  return result
}
