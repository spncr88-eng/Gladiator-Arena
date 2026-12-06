import type { TeamId } from '../../data'
import {
  canConfirmDeployment,
  isTeamDeploymentConfirmed,
  teamGladiatorsInZone,
  type GameState,
  type Intent,
} from '../../rules'

type Props = {
  state: GameState
  onIntent: (intent: Intent) => void
}

export function DeploymentPanel({ state, onIntent }: Props) {
  if (state.phase !== 'deployment') return null

  const teams = [...new Set(state.gladiators.filter((g) => !g.defeated).map((g) => g.team))] as TeamId[]

  return (
    <aside className="panel turn-panel deployment-panel" aria-live="polite">
      <h2>Deployment</h2>
      <p>Place your Gladiator.</p>
      <p className="muted tiny">
        Highlighted hexes on the straight edges in front of each gate are the only legal drops.
        Confirm ready to lock your side — colors clear when both sides lock.
      </p>
      {teams.map((team) => {
        const locked = isTeamDeploymentConfirmed(state, team)
        const inZone = teamGladiatorsInZone(state, team)
        const ready = canConfirmDeployment(state, team)
        const name = state.gladiators.find((g) => g.team === team)?.name ?? `Team ${team}`
        return (
          <div key={team} className="deployment-team" style={{ marginTop: 10 }}>
            <p>
              Team {team} · {name}
              {locked ? ' — locked' : inZone ? ' — placed' : ' — choose a highlighted hex'}
            </p>
            {!locked && (
              <button
                type="button"
                disabled={!ready}
                onClick={() => onIntent({ type: 'confirmDeployment', team })}
              >
                {ready ? 'Ready — lock deployment' : 'Place first, then confirm'}
              </button>
            )}
            {locked && <p className="muted tiny">Deployment locked for Team {team}.</p>}
          </div>
        )
      })}
    </aside>
  )
}
