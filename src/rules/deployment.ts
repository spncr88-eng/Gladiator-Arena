import {
  ARENA_CONFIG,
  DEPLOYMENT_ZONE,
  TEAM_COLORS,
  type HexCoord,
  type TeamId,
} from '../data'
import { hexEquals, hexesInRadius, inArena } from './hex'
import type { GameState, GladiatorId } from './types'

/**
 * Gate-edge columns on the axial q-axis (world ±X, where the 3D gates sit).
 * Team A → west / min-q; Team B → east / max-q.
 */
export function deploymentHexes(
  team: TeamId,
  radius = ARENA_CONFIG.radius,
  depth = DEPLOYMENT_ZONE.depth,
): HexCoord[] {
  const all = hexesInRadius(radius)
  const qs = all.map((h) => h.q)
  const edgeQ = team === 'A' ? Math.min(...qs) : Math.max(...qs)
  const colOk =
    team === 'A'
      ? (q: number) => q <= edgeQ + (depth - 1)
      : (q: number) => q >= edgeQ - (depth - 1)
  return all.filter((h) => colOk(h.q))
}

export function isDeploymentHex(
  team: TeamId,
  hex: HexCoord,
  radius = ARENA_CONFIG.radius,
): boolean {
  return deploymentHexes(team, radius).some((h) => hexEquals(h, hex))
}

export function deploymentHighlightColor(team: TeamId): string {
  return DEPLOYMENT_ZONE.colors[team] ?? TEAM_COLORS[team]
}

export function isTeamDeploymentConfirmed(
  state: GameState,
  team: TeamId,
): boolean {
  return state.deploymentConfirmed.includes(team)
}

export function teamGladiatorsInZone(state: GameState, team: TeamId): boolean {
  const zone = deploymentHexes(team)
  return state.gladiators
    .filter((g) => g.team === team && !g.defeated)
    .every((g) => zone.some((h) => hexEquals(h, g.position)))
}

/** Empty zone hexes the gladiator may still occupy while their team is unlocked. */
export function legalDeploymentHexes(
  state: GameState,
  gladiatorId: GladiatorId,
): HexCoord[] {
  if (state.phase !== 'deployment') return []
  const gladiator = state.gladiators.find((g) => g.id === gladiatorId)
  if (!gladiator || gladiator.defeated) return []
  if (isTeamDeploymentConfirmed(state, gladiator.team)) return []
  return deploymentHexes(gladiator.team).filter((hex) => {
    if (!inArena(hex)) return false
    if (hexEquals(gladiator.position, hex)) return true
    return !state.gladiators.some(
      (g) =>
        !g.defeated &&
        g.id !== gladiatorId &&
        hexEquals(g.position, hex),
    )
  })
}

export function canConfirmDeployment(
  state: GameState,
  team: TeamId,
): boolean {
  if (state.phase !== 'deployment') return false
  if (isTeamDeploymentConfirmed(state, team)) return false
  const fighters = state.gladiators.filter((g) => g.team === team && !g.defeated)
  if (fighters.length === 0) return false
  return teamGladiatorsInZone(state, team)
}

export function allDeploymentsConfirmed(state: GameState): boolean {
  const teams = new Set(
    state.gladiators.filter((g) => !g.defeated).map((g) => g.team),
  )
  return [...teams].every((team) => isTeamDeploymentConfirmed(state, team))
}

/** Colored board highlights for every team still placing. */
export function deploymentHighlights(
  state: GameState,
): { hex: HexCoord; color: string }[] {
  if (state.phase !== 'deployment') return []
  const teams = new Set(
    state.gladiators.filter((g) => !g.defeated).map((g) => g.team),
  )
  const out: { hex: HexCoord; color: string }[] = []
  for (const team of teams) {
    if (isTeamDeploymentConfirmed(state, team)) continue
    const color = deploymentHighlightColor(team)
    for (const hex of deploymentHexes(team)) {
      out.push({ hex, color })
    }
  }
  return out
}
