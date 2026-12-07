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
  /** Kept for call-site compatibility; confirm lives in DeployConfirmChrome. */
  onIntent?: (intent: Intent) => void
}

/** Side status for deployment — primary confirm lives in DeployConfirmChrome. */
export function DeploymentPanel({ state }: Props) {
  if (state.phase !== 'deployment') return null

  const teams = [...new Set(state.gladiators.filter((g) => !g.defeated).map((g) => g.team))] as TeamId[]

  return (
    <aside className="panel turn-panel deployment-panel" aria-live="polite">
      <h2>Deployment</h2>
      <p>Place your Gladiator on a highlighted gate hex.</p>
      <p className="muted tiny">
        Confirm with the bottom panel when placed. Colors clear when both sides lock.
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
              {locked
                ? ' — locked'
                : ready
                  ? ' — ready to deploy'
                  : inZone
                    ? ' — placed'
                    : ' — choose a highlighted hex'}
            </p>
            {locked && <p className="muted tiny">Deployment locked for Team {team}.</p>}
          </div>
        )
      })}
    </aside>
  )
}
