import { FOCUS_CONFIG } from '../data/focus'
import type { FocusChange, FocusEvent, GameState } from './types'

type FocusRequest = Pick<FocusChange, 'gladiatorId' | 'reason' | 'abilityId'> & { amount: number }

/** Called at authoritative combat boundaries, never by dice or presentation callbacks. */
export function applyCombatFocus(state: GameState, attackId: number, timing: FocusEvent['timing'], requests: readonly FocusRequest[]): GameState {
  const changes: FocusChange[] = []
  const gladiators = state.gladiators.map(g => {
    let focus = g.focus ?? FOCUS_CONFIG.matchStart
    for (const request of requests.filter(item => item.gladiatorId === g.id)) {
      const before = focus
      focus = Math.max(0, Math.min(g.focusMax ?? FOCUS_CONFIG.maximum, focus + request.amount))
      changes.push({ gladiatorId: g.id, reason: request.reason, abilityId: request.abilityId,
        before, after: focus, delta: focus - before, requestedDelta: request.amount })
    }
    return changes.some(change => change.gladiatorId === g.id) ? { ...g, focus } : g
  })
  return { ...state, gladiators, focusEvent: { id: `${attackId}:${timing}`, attackId, timing, changes } }
}

export function awardCombatFocus(state: GameState, attackId: number, attackerId: string, defenders: string | readonly string[], abilityBonus = 0, abilityId?: string): GameState {
  const defenderIds = typeof defenders === 'string' ? [defenders] : defenders
  return applyCombatFocus(state, attackId, 'resolution', [
    { gladiatorId: attackerId, reason: 'attacking', amount: FOCUS_CONFIG.generation.attacking },
    ...(abilityBonus > 0 ? [{ gladiatorId: attackerId, reason: 'ability' as const, amount: abilityBonus, abilityId }] : []),
    ...defenderIds.map(gladiatorId => ({ gladiatorId, reason: 'defending' as const, amount: FOCUS_CONFIG.generation.defending })),
  ])
}
