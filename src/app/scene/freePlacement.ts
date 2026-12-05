import { ARENA_CONFIG } from '../../data'
import { inArena, type GameState } from '../../rules'
import { worldToHex } from './hexMath'

/** Preserve exact XZ while retaining the nearest hex for the prototype rules. */
export function placeMiniature(state: GameState, id: string, position: { x: number; z: number }): GameState {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return state
  const hex = worldToHex(position.x, position.z, ARENA_CONFIG.hexSize)
  if (!inArena(hex) || !state.gladiators.some(g => g.id === id && !g.defeated)) return state
  return { ...state, selectedId: id, gladiators: state.gladiators.map(g => g.id === id
    ? { ...g, position: hex, tabletopPosition: { ...position } } : g) }
}
