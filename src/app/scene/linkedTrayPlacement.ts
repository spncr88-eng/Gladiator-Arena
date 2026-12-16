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
import { WALL_INNER_RADIUS } from './arenaSandRing'
import { homeTrayFlightPose, trayApproachTiming } from './attackTrayFlight'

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

function trayLayout(state: GameState, attackerId: string, defenderId: string) {
  const attacker = state.gladiators.findIndex(g => g.id === attackerId), defender = state.gladiators.findIndex(g => g.id === defenderId)
  const a = CHARACTER_MAT_PLACEMENTS[state.gladiators[attacker]?.team as MatPlayer]
  const b = CHARACTER_MAT_PLACEMENTS[state.gladiators[defender]?.team as MatPlayer]
  const alignmentYaw = a && b ? Math.atan2(a.x - b.x, a.z - b.z) : 0
  // Use physical off-grid placement where present, including other fighters and defeated miniatures still on the table.
  const obstacles = state.gladiators.map(g => {
    const [x, , z] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
    return { ...(g.tabletopPosition ?? { x, z }), radius: clearance, team: g.team }
  })
  return { alignmentYaw, obstacles, attacker: obstacles[attacker], defender: obstacles[defender] }
}

/** Place a grounded pair with each tray on its fighter's end of the attack line. */
export function besideFightersTrayPlace(state: GameState, attackerId: string, defenderId: string): LinkedTrayPlace | null {
  const { alignmentYaw, obstacles, attacker, defender } = trayLayout(state, attackerId, defenderId)
  if (!attacker || !defender) return null
  const dx = attacker.x - defender.x, dz = attacker.z - defender.z
  const angle = dx || dz ? Math.atan2(dx, dz) : alignmentYaw
  const yaw = Math.atan2(Math.sin(angle - alignmentYaw), Math.cos(angle - alignmentYaw))
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const midX = (attacker.x + defender.x) / 2, midZ = (attacker.z + defender.z) / 2
  // Leave one full hex from the line of figures to the near rim.
  const offset = halfWidth + Math.sqrt(3) * ARENA_CONFIG.hexSize
  const targets = [-offset, offset].map(side => ({ x: midX + side * cos, z: midZ - side * sin, yaw }))
  const fits = (pose: CombatTrayPose) => {
    // The farthest rotated corner must clear the inside of the circular wall.
    const x = Math.abs(pose.x * cos - pose.z * sin) + halfWidth
    const z = Math.abs(pose.x * sin + pose.z * cos) + halfDepth
    return Math.hypot(x, z) < WALL_INNER_RADIUS - .1 && linkedTrayPlaceClear(pose, alignmentYaw, obstacles)
  }
  // Schedule the landing from the actual board tray positions used by the renderer.
  const arrival = (pose: CombatTrayPose) => {
    const place = linkedTrayPlace(pose, true)
    const home = homeTrayFlightPose(attacker.team, 0)
    const other = homeTrayFlightPose(defender.team, 0)
    if (home && other) {
      const axis = Math.atan2(home.x - other.x, home.z - other.z)
      const { approachDelayMs } = trayApproachTiming(alignmentYaw + pose.yaw, axis)
      if (approachDelayMs) place.approachDelayMs = approachDelayMs
    }
    return place
  }
  const ideal = targets.find(fits)
  if (ideal) return arrival(ideal)

  // Near a wall or in a crowd, stay as close as possible to either target at the same angle.
  let best: CombatTrayPose | null = null, bestDistance = Infinity
  const limit = Math.floor(WALL_INNER_RADIUS * 4) / 4
  for (let x = -limit; x <= limit; x += .25) for (let z = -limit; z <= limit; z += .25) {
    const pose = { x, z, yaw }
    const distance = Math.min(...targets.map(t => (x - t.x) ** 2 + (z - t.z) ** 2))
    if (distance < bestDistance && fits(pose)) { best = pose; bestDistance = distance }
  }
  return best && arrival(best)
}

export function openingLinkedTrayPlace(state: GameState, attackerId: string, defenderId: string, preferred?: unknown): LinkedTrayPlace | null {
  const { alignmentYaw, obstacles } = trayLayout(state, attackerId, defenderId)
  const saved = validLinkedTrayPlace(preferred) ? preferred : { x: 0, z: 0, yaw: 0 }
  const pose = clearLinkedTrayPlace(saved, alignmentYaw, obstacles)
  return pose ? linkedTrayPlace(pose, saved.lowered === true) : null
}
