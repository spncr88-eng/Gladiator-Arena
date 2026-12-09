import { TEAM_IDS, tacticTitle, tacticValue, type TeamId } from '../data'
import type { GameState, InitiativeRoll } from './types'

function teamValues(rolls: InitiativeRoll[], team: TeamId): number[] {
  return rolls.filter((r) => r.team === team).map((r) => r.value)
}

/**
 * Compare two teams' tactic values (sorted descending).
 * Positive → A ahead, negative → B ahead, 0 → full tie.
 */
export function compareTeamInitiative(
  rolls: InitiativeRoll[],
  teamA: TeamId = 'A',
  teamB: TeamId = 'B',
): number {
  const a = teamValues(rolls, teamA).sort((x, y) => y - x)
  const b = teamValues(rolls, teamB).sort((x, y) => y - x)
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) {
    const va = a[i] ?? -1
    const vb = b[i] ?? -1
    if (va !== vb) return va - vb
  }
  return 0
}

/**
 * Initiative is the printed number on each living fighter's locked tactic.
 * No dice are rolled. A tie is left unresolved.
 */
export function resolveTacticInitiative(
  state: GameState,
): { ok: true; rolls: InitiativeRoll[]; winner: TeamId } | { ok: false; error: string } {
  const living = state.gladiators.filter((g) => !g.defeated)
  if (living.length === 0) return { ok: false, error: 'No gladiators left to compare' }

  const rolls: InitiativeRoll[] = []
  for (const g of living) {
    if (!g.tacticId) {
      return { ok: false, error: `${g.name} has not locked a tactic` }
    }
    const value = tacticValue(g.tacticId)
    if (value === null) return { ok: false, error: 'Unknown tactic' }
    rolls.push({
      gladiatorId: g.id,
      team: g.team,
      tacticId: g.tacticId,
      value,
    })
  }

  const cmp = compareTeamInitiative(rolls)
  if (cmp === 0) {
    return { ok: false, error: 'Initiative is tied. The tie rule is not set yet.' }
  }
  return { ok: true, rolls, winner: cmp > 0 ? 'A' : 'B' }
}

const TEAM_RING: readonly TeamId[] = TEAM_IDS

/** Teams in activation order, starting with `first`. */
export function teamsInOrder(first: TeamId): TeamId[] {
  const start = Math.max(0, TEAM_RING.indexOf(first))
  return [...TEAM_RING.slice(start), ...TEAM_RING.slice(0, start)]
}

/** The paired side for the act-first / act-second choice. */
const OPPOSITE: Record<TeamId, TeamId> = {
  A: 'B',
  B: 'A',
  C: 'D',
  D: 'C',
  E: 'F',
  F: 'E',
  G: 'H',
  H: 'G',
  I: 'A',
}

export function otherTeam(team: TeamId): TeamId {
  return OPPOSITE[team]
}

export function formatTacticInitiative(roll: InitiativeRoll, name: string): string {
  const title = tacticTitle(roll.tacticId) ?? roll.tacticId
  return `${name} (T${roll.team}): ${title} ${roll.value}`
}

/** Face-down or revealed tactic for each gladiator who has readied one. */
export type TacticSelection = {
  tacticId: string
  revealed: boolean
}

/** Gladiator id → locked tactic. Absent until that fighter readies a card. */
export function tacticSelections(state: GameState): Record<string, TacticSelection> {
  const selections: Record<string, TacticSelection> = {}
  for (const gladiator of state.gladiators) {
    if (!gladiator.tacticId) continue
    selections[gladiator.id] = {
      tacticId: gladiator.tacticId,
      revealed: gladiator.tacticRevealed,
    }
  }
  return selections
}
