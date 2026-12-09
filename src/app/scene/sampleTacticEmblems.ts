import type { TacticEmblemState } from '../../rules/tacticEmblems'

/**
 * Stand-in until the Cards lane publishes the selected tactic per gladiator.
 * Order 1 is activating with Defensive Stance still in play. Order 2 is waiting
 * with Counterattack. Badge numbers are activation order, not card values
 * (Defensive Stance and Counterattack both print 0 and 1).
 */
export const SAMPLE_TACTIC_EMBLEMS: TacticEmblemState[] = [
  {
    gladiatorId: 'gla-a1',
    tacticId: 'tactic-defensive-stance',
    order: 1,
    mark: 'activating',
    expired: false,
  },
  {
    gladiatorId: 'gla-b1',
    tacticId: 'tactic-counterattack',
    order: 2,
    mark: 'upcoming',
    expired: false,
  },
]
