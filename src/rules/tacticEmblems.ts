import type { TeamId } from '../data'
import { otherTeam, type TacticSelection } from './initiative'

/** What the numbered badge shows. Independent of whether the tactic is still in play. */
export type TacticEmblemMark = 'activating' | 'upcoming' | 'completed'

export type TacticEmblemState = {
  gladiatorId: string
  tacticId: string
  /** 1-based place in this round's activation sequence. Not the card's printed initiative. */
  order: number
  mark: TacticEmblemMark
  /** Dim the tactic symbol. Independent of `mark`. */
  expired: boolean
}

type Fighter = {
  id: string
  team: TeamId
  defeated?: boolean
}

/**
 * Who acts, in order. Teams alternate, starting with `firstTeam`.
 * Within a team, roster order is kept. Defeated fighters are skipped.
 */
export function activationSequence(gladiators: readonly Fighter[], firstTeam: TeamId): string[] {
  const living = gladiators.filter((g) => !g.defeated)
  const queues: Record<TeamId, string[]> = {
    A: living.filter((g) => g.team === 'A').map((g) => g.id),
    B: living.filter((g) => g.team === 'B').map((g) => g.id),
  }
  const turn: TeamId[] = [firstTeam, otherTeam(firstTeam)]
  const sequence: string[] = []
  let progressed = true
  while (progressed) {
    progressed = false
    for (const team of turn) {
      const id = queues[team].shift()
      if (!id) continue
      sequence.push(id)
      progressed = true
    }
  }
  return sequence
}

/**
 * Badge number, activation mark, and whether the tactic symbol is dimmed.
 * A finished activation does not expire the tactic: Defensive Stance can stay
 * bright after that gladiator is done, for as long as the effect is in play.
 */
export function tacticEmblems(input: {
  gladiators: readonly Fighter[]
  firstTeam: TeamId
  tactics: Readonly<Record<string, string | null | undefined>>
  activeId: string | null
  activatedIds: readonly string[]
  expiredIds: readonly string[]
}): TacticEmblemState[] {
  const activated = new Set(input.activatedIds)
  const expired = new Set(input.expiredIds)
  const sequence = activationSequence(input.gladiators, input.firstTeam)
  const emblems: TacticEmblemState[] = []
  sequence.forEach((id, index) => {
    const tacticId = input.tactics[id]
    if (!tacticId) return
    const mark: TacticEmblemMark =
      input.activeId === id ? 'activating' : activated.has(id) ? 'completed' : 'upcoming'
    emblems.push({
      gladiatorId: id,
      tacticId,
      order: index + 1,
      mark,
      expired: expired.has(id),
    })
  })
  return emblems
}

/**
 * Overhead badges for tactics that are face up, once activation order is known.
 * Face-down cards stay hidden. Order is not chosen until `firstTeam` is set.
 * Expiry is still a separate list: finishing an activation does not dim the symbol.
 */
export function emblemsForRevealedTactics(input: {
  gladiators: readonly Fighter[]
  firstTeam: TeamId | null
  selections: Readonly<Record<string, TacticSelection>>
  activeId: string | null
  activatedIds: readonly string[]
  expiredIds?: readonly string[]
}): TacticEmblemState[] {
  if (!input.firstTeam) return []
  const tactics: Record<string, string | null> = {}
  for (const gladiator of input.gladiators) {
    const selection = input.selections[gladiator.id]
    tactics[gladiator.id] = selection?.revealed ? selection.tacticId : null
  }
  return tacticEmblems({
    gladiators: input.gladiators,
    firstTeam: input.firstTeam,
    tactics,
    activeId: input.activeId,
    activatedIds: input.activatedIds,
    expiredIds: input.expiredIds ?? [],
  })
}
