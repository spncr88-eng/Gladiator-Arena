import { ARENA_CONFIG } from '../../data'
import { hexEquals, inArena, isDeploymentHex, seatedTeams, type GameState } from '../../rules'
import { BASE_DIAMETER, onTable, TabletopMotion, type TablePositions } from './tabletopMotion'
import { hexToWorld, worldToHex } from './hexMath'

/** Staging hex when a miniature sits on the table but off the arena disk. */
const OFF_BOARD_HEX = { q: 0, r: 0 }

/** Free lifting ends when a team locks deployment, and stays off through the match. */
export function canLiftGladiator(state: GameState, id: string): boolean {
  const gladiator = state.gladiators.find((g) => g.id === id)
  return Boolean(gladiator && !gladiator.defeated
    && (state.phase === 'table' || state.phase === 'equipment' || state.phase === 'deployment')
    && !state.deploymentConfirmed.includes(gladiator.team))
}

/**
 * A deployment-zone drop sits on the hex center. Anywhere else keeps the exact
 * table coordinates so a piece can rest between hexes or off the arena.
 */
function centeredDeploymentDrop(
  state: GameState,
  id: string,
  point: { x: number; z: number },
): { x: number; z: number } | null {
  if (state.phase !== 'deployment') return null
  const gladiator = state.gladiators.find((g) => g.id === id && !g.defeated)
  if (!gladiator) return null
  const hex = worldToHex(point.x, point.z, ARENA_CONFIG.hexSize)
  if (!inArena(hex)) return null
  const seated = seatedTeams(state.gladiators)
  const onDeploymentHex = seated.some((team) =>
    isDeploymentHex(team, hex, undefined, seated),
  )
  if (!onDeploymentHex) return null
  const taken = state.gladiators.some(
    (g) => !g.defeated && g.id !== id && hexEquals(g.position, hex),
  )
  if (taken) return null
  const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize)
  return { x, z }
}

/**
 * Preserve exact XZ on the table. Arena hexes update rules position when the drop
 * is on the board; off-board drops keep a non-deployment staging hex so Ready
 * does not falsely lock while the piece is visually away from its gate zone.
 * A drop whose nearest hex is a deployment hex snaps to that hex's center.
 */
export function placeMiniature(state: GameState, id: string, position: { x: number; z: number }, resolved?: TablePositions): GameState {
  if (!canLiftGladiator(state, id)) return state
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return state
  if (!state.gladiators.some(g => g.id === id && !g.defeated)) return state
  if (!onTable(position, BASE_DIAMETER / 2)) return state
  const motion = new TabletopMotion(Object.fromEntries(state.gladiators.map(g => {
    const [x, , z] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
    return [g.id, g.tabletopPosition ?? { x, z }]
  })))
  if (!resolved) motion.move(id, position)
  const positions = resolved ?? motion.positions
  return { ...state, selectedId: id, gladiators: state.gladiators.map(g => {
    if (g.id === id) {
      const point = positions[g.id] ?? position
      const centered = centeredDeploymentDrop(state, id, point)
      const dropPoint = centered ?? point
      const dropHex = worldToHex(dropPoint.x, dropPoint.z, ARENA_CONFIG.hexSize)
      return {
        ...g,
        position: inArena(dropHex) ? dropHex : { ...OFF_BOARD_HEX },
        tabletopPosition: { ...dropPoint },
      }
    }
    // A still-deploying piece must not push an already locked fighter out of place.
    if (!canLiftGladiator(state, g.id)) return g
    const point = positions[g.id]
    if (!point) return g
    const dropHex = worldToHex(point.x, point.z, ARENA_CONFIG.hexSize)
    return {
      ...g,
      position: inArena(dropHex) ? dropHex : g.position,
      tabletopPosition: { ...point },
    }
  }) }
}
