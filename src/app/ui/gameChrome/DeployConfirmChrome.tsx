import { ARENA_CONFIG, type TeamId } from '../../../data'
import {
  canConfirmDeployment,
  isTeamDeploymentConfirmed,
  teamGladiatorsInZone,
  type GameState,
  type Intent,
} from '../../../rules'
import { hexToWorld } from '../../scene/hexMath'
import { placeMiniature } from '../../scene/freePlacement'
import { GameActionPanel } from './GameActionPanel'

type Props = {
  player?: TeamId
  state: GameState
  onIntent: (intent: Intent) => void
  onState: (next: GameState) => void
}

/** Prefer a team that can confirm; otherwise null. */
function pendingTeam(state: GameState): TeamId | null {
  if (state.phase !== 'deployment') return null
  const teams = [
    ...new Set(state.gladiators.filter((g) => !g.defeated).map((g) => g.team)),
  ] as TeamId[]
  // Prefer the selected fighter's team when ready.
  if (state.selectedId) {
    const selected = state.gladiators.find((g) => g.id === state.selectedId)
    if (selected && canConfirmDeployment(state, selected.team)) return selected.team
  }
  return teams.find((team) => canConfirmDeployment(state, team)) ?? null
}

/**
 * Bottom-center deploy confirmation chrome.
 * Visible when a gladiator sits on a legal deployment hex and the team is unlocked.
 */
export function DeployConfirmChrome({ state, onIntent, onState, player }: Props) {
  const team = player ?? pendingTeam(state)
  if (state.phase !== 'deployment') return null
  if (!team) return null
  if (isTeamDeploymentConfirmed(state, team)) return null
  if (!teamGladiatorsInZone(state, team)) return null

  const fighters = state.gladiators.filter((g) => g.team === team && !g.defeated)

  const cancel = () => {
    let next = state
    for (const g of fighters) {
      const spawn = ARENA_CONFIG.spawns[g.id as keyof typeof ARENA_CONFIG.spawns]
      if (!spawn) continue
      const [x, , z] = hexToWorld(spawn, ARENA_CONFIG.hexSize)
      next = placeMiniature(next, g.id, { x, z })
    }
    onState(next)
  }

  return (
    <GameActionPanel
      title="DEPLOY GLADIATOR"
      ariaLabel="Confirm gladiator deployment"
      secondary={{ label: 'Cancel', onClick: cancel }}
      primary={{
        label: 'Deploy',
        leading: '✓',
        onClick: () => onIntent({ type: 'confirmDeployment', team }),
      }}
    />
  )
}
