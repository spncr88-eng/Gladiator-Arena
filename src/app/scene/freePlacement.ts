import { ARENA_CONFIG } from '../../data'
import { inArena, type GameState } from '../../rules'
import { TabletopMotion, type TablePositions } from './tabletopMotion'
import { hexToWorld, worldToHex } from './hexMath'

/** Preserve exact XZ while retaining the nearest hex for the prototype rules. */
export function placeMiniature(state: GameState, id: string, position: { x: number; z: number }, resolved?: TablePositions): GameState {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return state
  const hex = worldToHex(position.x, position.z, ARENA_CONFIG.hexSize)
  if (!inArena(hex) || !state.gladiators.some(g => g.id === id && !g.defeated)) return state
  const motion = new TabletopMotion(Object.fromEntries(state.gladiators.map(g => {
    const [x, , z] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
    return [g.id, g.tabletopPosition ?? { x, z }]
  })))
  if (!resolved) motion.move(id, position)
  const positions = resolved ?? motion.positions
  return { ...state, selectedId: id, gladiators: state.gladiators.map(g => {
    const point = positions[g.id]
    return point ? { ...g, position: worldToHex(point.x, point.z, ARENA_CONFIG.hexSize), tabletopPosition: { ...point } } : g
  }) }
}
