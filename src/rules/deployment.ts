import {
  ARENA_CONFIG,
  DEPLOYMENT_ZONE,
  TEAM_COLORS,
  TEAM_IDS,
  type HexCoord,
  type TeamId,
} from '../data'
import { hexEquals, hexesInRadius, inArena } from './hex'
import type { GameState, GladiatorId } from './types'

/** Living teams in roster order. Two players stay on the full west and east gates. */
export function seatedTeams(
  gladiators: readonly { team: TeamId; defeated?: boolean }[],
): TeamId[] {
  const living = new Set(gladiators.filter((g) => !g.defeated).map((g) => g.team))
  const ordered = TEAM_IDS.filter((team) => living.has(team))
  return ordered.length > 0 ? ordered : ['A', 'B']
}

/** The two gate columns: west (min q) and east (max q), `depth` columns each. */
export function standardGateHexes(
  radius = ARENA_CONFIG.radius,
  depth = DEPLOYMENT_ZONE.depth,
): { west: HexCoord[]; east: HexCoord[] } {
  const all = hexesInRadius(radius)
  const qs = all.map((h) => h.q)
  const minQ = Math.min(...qs)
  const maxQ = Math.max(...qs)
  return {
    west: all.filter((h) => h.q <= minQ + (depth - 1)),
    east: all.filter((h) => h.q >= maxQ - (depth - 1)),
  }
}

/** Even seats take the original west gate; odd seats take the original east gate. */
export function deploymentSide(
  team: TeamId,
  seated: readonly TeamId[] = ['A', 'B'],
): 'west' | 'east' | null {
  const index = seated.indexOf(team)
  if (index < 0) return null
  return index % 2 === 0 ? 'west' : 'east'
}

/**
 * The original two-team gate: full west columns or full east columns.
 * Any color uses that same shape — first seated color on west, second on east.
 * Extra colors on a side share that whole gate, they do not get a sliced strip.
 */
export function deploymentHexes(
  team: TeamId,
  radius = ARENA_CONFIG.radius,
  depth = DEPLOYMENT_ZONE.depth,
  seated: readonly TeamId[] = ['A', 'B'],
): HexCoord[] {
  const side = deploymentSide(team, seated)
  if (!side) return []
  const gates = standardGateHexes(radius, depth)
  return side === 'west' ? gates.west : gates.east
}

export function isDeploymentHex(
  team: TeamId,
  hex: HexCoord,
  radius = ARENA_CONFIG.radius,
  seated: readonly TeamId[] = ['A', 'B'],
): boolean {
  return deploymentHexes(team, radius, DEPLOYMENT_ZONE.depth, seated).some((h) =>
    hexEquals(h, hex),
  )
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

function zoneFor(state: GameState, team: TeamId): HexCoord[] {
  return deploymentHexes(
    team,
    ARENA_CONFIG.radius,
    DEPLOYMENT_ZONE.depth,
    seatedTeams(state.gladiators),
  )
}

export function teamGladiatorsInZone(state: GameState, team: TeamId): boolean {
  const zone = zoneFor(state, team)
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
  return zoneFor(state, gladiator.team).filter((hex) => {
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
  const seen = new Set<string>()
  for (const team of teams) {
    if (isTeamDeploymentConfirmed(state, team)) continue
    const color = deploymentHighlightColor(team)
    for (const hex of zoneFor(state, team)) {
      const key = `${hex.q},${hex.r}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ hex, color })
    }
  }
  return out
}
