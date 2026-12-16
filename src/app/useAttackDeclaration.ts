import { useEffect, useRef } from 'react'
import type { GameState } from '../rules'
import type { CombatCommand } from '../rules/combatExchange'

/** Publish local targeting once, including targets chosen after an approach move. */
export function useAttackDeclaration(state: GameState, targetId: string | null, actor: string | null, command: (action: CombatCommand) => boolean) {
  const lastRequest = useRef('')
  useEffect(() => {
    const key = `${state.activeGladiatorId ?? ''}:${targetId ?? ''}`
    if (lastRequest.current === key || state.pendingAttack || state.attackDeclaration?.attackChoice) return
    const attacker = state.gladiators.find(g => g.id === state.activeGladiatorId)
    if (actor && actor !== attacker?.team) { lastRequest.current = key; return }
    const selection = state.attackDeclaration
    const accepted = targetId && attacker
      ? command({ type: 'target', attackerId: attacker.id, defenderId: targetId })
      : selection ? command({ type: 'cancel-target', declarationId: selection.id }) : true
    if (accepted) lastRequest.current = key
  }, [state, targetId, actor, command])
}
