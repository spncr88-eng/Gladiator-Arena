import type { GameState } from '../../../rules'
import type { CombatCommand } from '../../../rules/combatExchange'
import { PerfectGuardChrome } from './PerfectGuardChrome'

export function PerfectGuardResponse({ state, actor, onCommand }: {
  state: GameState; actor: string | null; onCommand: (command: CombatCommand) => boolean
}) {
  const selection = state.attackDeclaration
  if (!selection || selection.defenderReady || state.pendingAttack) return null
  const defender = state.gladiators.find(g => g.id === selection.defenderId)!
  const attacker = state.gladiators.find(g => g.id === selection.attackerId)!
  const ownDefense = !actor || actor === defender.team
  return <>
    {ownDefense ? <PerfectGuardChrome key={selection.id} state={state} actor={actor} gladiatorId={defender.id}
      onDeclare={gladiatorId => onCommand({ type: 'perfect-guard', gladiatorId })}
      onPass={() => onCommand({ type: 'pass-guard', declarationId: selection.id })}/>
      : selection.attackChoice ? <div className="perfect-guard__waiting" role="status">Waiting for opponent.</div> : null}
    {(!actor || actor === attacker.team) && <button className="perfect-guard__cancel" type="button"
      onClick={() => onCommand({ type: 'cancel-target', declarationId: selection.id })}>Cancel targeting</button>}
  </>
}
