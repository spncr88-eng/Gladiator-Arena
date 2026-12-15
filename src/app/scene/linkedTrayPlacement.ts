import { ARENA_CONFIG } from '../../data'
import { LINKED_TRAY_POSITION_LIMIT } from '../../data/tabletopDimensions'
import type { GameState } from '../../rules'
import { clampCombatTrayPose, linkedTrayPlace, type CombatTrayPose, type LinkedTrayPlace } from '../../rules/combatTrayGlide'
import { CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import { DEFAULT_FLOATING_TRAY } from '../dice/floatingTray/floatingTrayTypes'
import { ATTACK_TRAY_SCALE } from './attackTrayHover'
import { hexToWorld } from './hexMath'
import { GLADIATOR_MODELS, miniatureBaseRadius } from './gladiatorModels'
import { validLinkedTrayPlace } from './linkedTrayMemory'

type Obstacle = { x: number; z: number; radius: number }
const halfWidth = DEFAULT_FLOATING_TRAY.width * ATTACK_TRAY_SCALE / 2
const halfDepth = DEFAULT_FLOATING_TRAY.depth * ATTACK_TRAY_SCALE // Two joined trays.
// Allow a little breathing room around the widest approved miniature base.
const clearance = Math.max(...Object.values(GLADIATOR_MODELS).map(miniatureBaseRadius)) + .15

export function linkedTrayPlaceClear(pose: CombatTrayPose, alignmentYaw: number, obstacles: readonly Obstacle[]) {
  const yaw = alignmentYaw + pose.yaw, cos = Math.cos(yaw), sin = Math.sin(yaw)
  return obstacles.every(obstacle => {
    const dx = obstacle.x - pose.x, dz = obstacle.z - pose.z
    const x = dx * cos - dz * sin, z = dx * sin + dz * cos
    const outsideX = Math.max(0, Math.abs(x) - halfWidth), outsideZ = Math.max(0, Math.abs(z) - halfDepth)
    return outsideX * outsideX + outsideZ * outsideZ > obstacle.radius * obstacle.radius
  })
}

/** Preserve a clear saved pose exactly; otherwise choose the nearest clear quarter-unit spot. */
export function clearLinkedTrayPlace(preferred: CombatTrayPose, alignmentYaw: number, obstacles: readonly Obstacle[]): CombatTrayPose | null {
  const desired = clampCombatTrayPose(preferred)
  if (linkedTrayPlaceClear(desired, alignmentYaw, obstacles)) return desired
  const candidates: CombatTrayPose[] = []
  const limit = Math.floor(LINKED_TRAY_POSITION_LIMIT * 4) / 4
  for (let x = -limit; x <= limit; x += .25) for (let z = -limit; z <= limit; z += .25) candidates.push({ x, z, yaw: desired.yaw })
  const distance = (pose: CombatTrayPose) => (pose.x - desired.x) ** 2 + (pose.z - desired.z) ** 2
  candidates.sort((a, b) => distance(a) - distance(b) || (a.x * a.x + a.z * a.z) - (b.x * b.x + b.z * b.z))
  return candidates.find(pose => linkedTrayPlaceClear(pose, alignmentYaw, obstacles)) ?? null
}

export function openingLinkedTrayPlace(state: GameState, attackerId: string, defenderId: string, preferred?: unknown): LinkedTrayPlace | null {
  const attacker = state.gladiators.find(g => g.id === attackerId), defender = state.gladiators.find(g => g.id === defenderId)
  const a = CHARACTER_MAT_PLACEMENTS[attacker?.team as MatPlayer], b = CHARACTER_MAT_PLACEMENTS[defender?.team as MatPlayer]
  const alignmentYaw = a && b ? Math.atan2(a.x - b.x, a.z - b.z) : 0
  // Use physical off-grid placement where present, including other fighters and defeated miniatures still on the table.
  const obstacles = state.gladiators.map(g => {
    const [x, , z] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
    return { ...(g.tabletopPosition ?? { x, z }), radius: clearance }
  })
  const saved = validLinkedTrayPlace(preferred) ? preferred : { x: 0, z: 0, yaw: 0 }
  const pose = clearLinkedTrayPlace(saved, alignmentYaw, obstacles)
  return pose ? linkedTrayPlace(pose, saved.lowered === true) : null
}
