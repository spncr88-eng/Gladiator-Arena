import type { TeamId } from '../../../data'
import type { GameState, Intent } from '../../../rules'

export function PhaseFlowChrome({ state, player, onIntent, onEndTurn, onNextRound }: {
  state: GameState; player: TeamId; onIntent: (intent: Intent) => void;
  onEndTurn: () => void; onNextRound: () => void;
}) {
  if (state.playtest.combatPractice || state.playtest.freeMovement || state.pendingAttack || state.attackDeclaration) return null
  const ready = state.phaseReady?.includes(player)
  if (state.phase === 'equipment' || state.phase === 'deployed') {
    const equipment = state.phase === 'equipment'
    return <div className="match-setup-banner match-setup-banner--actions" role="status">
      <p>{equipment ? 'Equip your items and make any changes before deployment.' : 'Both players are deployed. Explore the table, then ready up for initiation.'}</p>
      <div><button disabled={ready} onClick={() => onIntent({ type: equipment ? 'readyForDeployment' : 'readyForInitiation', team: player })}>
        {ready ? 'Ready · waiting for the other player' : equipment ? 'Begin deployment' : 'Ready'}
      </button></div>
    </div>
  }
  if (state.phase === 'chooseTactic') {
    const mine = state.gladiators.find(g => g.team === player && !g.defeated)
    return <p className="match-setup-banner" role="status">{mine?.tacticId ? 'Your initiation card is locked. Waiting for the other player.' : 'Initiation · Choose and lock an initiation card in front of your gladiator.'}</p>
  }
  if (state.phase === 'activation') {
    const active = state.gladiators.find(g => g.id === state.activeGladiatorId)
    if (!active) return null
    return <div className="match-setup-banner match-setup-banner--actions" role="status">
      <p>{active.name} · {state.hasMoved ? 'Attack an enemy in legal range, or end your turn.' : 'Move, then attack an enemy in legal range if you want.'}</p>
      {active.team === player && <div><button onClick={onEndTurn}>End turn</button></div>}
    </div>
  }
  if (state.phase === 'betweenRound') return <div className="match-setup-banner match-setup-banner--actions" role="status">
    <p>Both players have acted.</p><div><button onClick={onNextRound}>Next round · Initiation</button></div>
  </div>
  return null
}
