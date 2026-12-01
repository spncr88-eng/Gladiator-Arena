import type { TeamId } from '../data'
import type { Rng } from './rng'
import type { GameState, InitiativeRoll } from './types'

function teamSums(rolls: InitiativeRoll[], team: TeamId): number[] {
  return rolls.filter((r) => r.team === team).map((r) => r.sum)
}

/**
 * Compare two teams' initiative pools (sorted descending).
 * Positive → A ahead, negative → B ahead, 0 → full tie.
 */
export function compareTeamInitiative(
  rolls: InitiativeRoll[],
  teamA: TeamId = 'A',
  teamB: TeamId = 'B',
): number {
  const a = teamSums(rolls, teamA).sort((x, y) => y - x)
  const b = teamSums(rolls, teamB).sort((x, y) => y - x)
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) {
    const va = a[i] ?? -1
    const vb = b[i] ?? -1
    if (va !== vb) return va - vb
  }
  return 0
}

export function rollBlueDice(count: number, rng: Rng): number[] {
  const dice: number[] = []
  for (let i = 0; i < count; i++) {
    dice.push(rng.int(1, 6))
  }
  return dice
}

/** One pass of blue-dice initiative for all living gladiators. */
export function rollInitiativeOnce(
  state: GameState,
  rng: Rng,
): InitiativeRoll[] {
  return state.gladiators.map((g) => {
    const dice = rollBlueDice(g.blue, rng)
    const sum = dice.reduce((a, b) => a + b, 0)
    return { gladiatorId: g.id, team: g.team, dice, sum }
  })
}

/**
 * Roll until a team wins (reroll on full lexicographic tie).
 * Returns rolls of the decisive pass and the winning team.
 */
export function resolveInitiative(
  state: GameState,
  rng: Rng,
  maxRerolls = 50,
): { rolls: InitiativeRoll[]; winner: TeamId; rerolls: number } {
  let rerolls = 0
  for (;;) {
    const rolls = rollInitiativeOnce(state, rng)
    const cmp = compareTeamInitiative(rolls)
    if (cmp !== 0) {
      return { rolls, winner: cmp > 0 ? 'A' : 'B', rerolls }
    }
    rerolls++
    if (rerolls >= maxRerolls) {
      // Extremely unlikely; break deterministically toward team A.
      return { rolls, winner: 'A', rerolls }
    }
  }
}

export function otherTeam(team: TeamId): TeamId {
  return team === 'A' ? 'B' : 'A'
}

export function formatRoll(roll: InitiativeRoll, name: string): string {
  return `${name} (T${roll.team}): [${roll.dice.join(', ')}] = ${roll.sum}`
}
