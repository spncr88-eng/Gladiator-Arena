import { gladiatorCardHealth } from '../data/gladiatorCardHealth'
import type { TeamId } from '../data/gladiators'
import type { GameState } from './types'

/** Reconcile card selection without healing damage or reviving defeated fighters. */
export function applySelectedCardHealth(state: GameState, cards: Partial<Record<TeamId, string>>): GameState {
  let changed = false
  const gladiators = state.gladiators.map(g => {
    const id = cards[g.team]
    if (!id) return g
    const healthMax = gladiatorCardHealth(id)
    if (healthMax === g.healthMax) return g
    changed = true
    const damage = Math.max(0, g.healthMax - g.health)
    return { ...g, healthMax, health: g.defeated ? 0 : Math.max(0, healthMax - damage) }
  })
  return changed ? { ...state, gladiators } : state
}
