import { ARENA_CONFIG } from '../../data'
import { inArena, type GameState } from '../../rules'
import { BASE_DIAMETER, onTable, TabletopMotion, type TablePositions } from './tabletopMotion'
import { hexToWorld, worldToHex } from './hexMath'

/** Staging hex when a miniature sits on the table but off the arena disk. */
const OFF_BOARD_HEX = { q: 0, r: 0 }

/**
 * Preserve exact XZ on the table. Arena hexes update rules position when the drop
 * is on the board; off-board drops keep a non-deployment staging hex so Ready
 * does not falsely lock while the piece is visually away from its gate zone.
 */
export function placeMiniature(state: GameState, id: string, position: { x: number; z: number }, resolved?: TablePositions): GameState {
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
      const dropHex = worldToHex(point.x, point.z, ARENA_CONFIG.hexSize)
      return {
        ...g,
        position: inArena(dropHex) ? dropHex : { ...OFF_BOARD_HEX },
        tabletopPosition: { ...point },
      }
    }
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
