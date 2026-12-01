import { TEAM_COLORS, type TeamId } from '../../data'
import type { GameState, InitiativeRoll } from '../../rules'

type Props = {
  state: GameState
  onRollInitiative: () => void
  onChooseOrder: (actFirst: boolean) => void
  onEndActivation: () => void
  onBeginNextRound: () => void
}

function RollList({ rolls }: { rolls: InitiativeRoll[] }) {
  return (
    <ul className="init-rolls">
      {rolls.map((r) => (
        <li key={r.gladiatorId}>
          <span
            className="swatch"
            style={{ background: TEAM_COLORS[r.team] }}
            aria-hidden="true"
          />
          <span className="mono">
            {r.dice.join('+')}={r.sum}
          </span>
        </li>
      ))}
    </ul>
  )
}

function teamLabel(team: TeamId | null): string {
  return team ? `Team ${team}` : '—'
}

export function TurnPanel({
  state,
  onRollInitiative,
  onChooseOrder,
  onEndActivation,
  onBeginNextRound,
}: Props) {
  const active = state.gladiators.find((g) => g.id === state.activeGladiatorId)

  return (
    <aside className="panel">
      <h2>Turn</h2>
      <div className="stat-row">
        <span className="label">Round</span>
        <span className="value">{state.round}</span>
      </div>
      <div className="stat-row">
        <span className="label">Phase</span>
        <span className="value">{state.phase}</span>
      </div>
      {state.actingTeam && (
        <div className="stat-row">
          <span className="label">Acting</span>
          <span
            className="value team-badge"
            style={{ background: TEAM_COLORS[state.actingTeam] }}
          >
            {teamLabel(state.actingTeam)}
          </span>
        </div>
      )}
      {active && (
        <div className="stat-row">
          <span className="label">Active</span>
          <span className="value">{active.name}</span>
        </div>
      )}

      <div className="divider" />

      {state.phase === 'initiative' && (
        <button type="button" className="primary-btn" onClick={onRollInitiative}>
          Roll initiative
        </button>
      )}

      {state.phase === 'chooseOrder' && state.initiativeWinner && (
        <div className="stack-actions">
          <p className="muted">
            Team {state.initiativeWinner} won initiative.
          </p>
          {state.initiativeRolls && <RollList rolls={state.initiativeRolls} />}
          <button
            type="button"
            className="primary-btn"
            onClick={() => onChooseOrder(true)}
          >
            Act first
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => onChooseOrder(false)}
          >
            Act second
          </button>
        </div>
      )}

      {state.phase === 'activation' && !state.activeGladiatorId && (
        <p className="muted">
          Team {state.actingTeam}: choose an unactivated gladiator to activate.
        </p>
      )}

      {state.phase === 'activation' && state.activeGladiatorId && (
        <div className="stack-actions">
          <p className="muted">
            {active?.name}: move and/or attack (either order), then end.
            {state.hasMoved ? ' · moved' : ''}
            {state.hasAttacked ? ' · attacked' : ''}
          </p>
          <p className="muted tiny">
            Red ring = adjacent attack target. Yellow hexes = legal moves.
          </p>
          <button type="button" className="primary-btn" onClick={onEndActivation}>
            End activation
          </button>
        </div>
      )}

      {state.phase === 'betweenRound' && (
        <div className="stack-actions">
          <p className="muted">Round complete. Stamina will regen +1.</p>
          <button type="button" className="primary-btn" onClick={onBeginNextRound}>
            Begin next round
          </button>
        </div>
      )}

      {state.phase === 'matchOver' && (
        <p className="combat-headline">Team {state.winner} wins!</p>
      )}
    </aside>
  )
}
