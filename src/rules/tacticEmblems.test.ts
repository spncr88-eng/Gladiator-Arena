import { describe, expect, it } from 'vitest'
import { activationSequence, emblemsForRevealedTactics, tacticEmblems } from './tacticEmblems'

const pair = [
  { id: 'gla-a1', team: 'A' as const },
  { id: 'gla-b1', team: 'B' as const },
]

describe('activationSequence', () => {
  it('alternates teams, starting with whoever was chosen to act first', () => {
    expect(activationSequence(pair, 'A')).toEqual(['gla-a1', 'gla-b1'])
    expect(activationSequence(pair, 'B')).toEqual(['gla-b1', 'gla-a1'])
  })

  it('keeps roster order inside a team when sides alternate', () => {
    const four = [
      { id: 'a1', team: 'A' as const },
      { id: 'a2', team: 'A' as const },
      { id: 'b1', team: 'B' as const },
      { id: 'b2', team: 'B' as const },
    ]
    expect(activationSequence(four, 'A')).toEqual(['a1', 'b1', 'a2', 'b2'])
    expect(activationSequence(four, 'B')).toEqual(['b1', 'a1', 'b2', 'a2'])
  })

  it('skips a defeated fighter and does not leave a gap in the sequence', () => {
    expect(
      activationSequence(
        [
          { id: 'gla-a1', team: 'A', defeated: true },
          { id: 'gla-b1', team: 'B' },
        ],
        'A',
      ),
    ).toEqual(['gla-b1'])
  })
})

describe('tacticEmblems', () => {
  it('numbers activation order, not the printed initiative on the card', () => {
    const emblems = tacticEmblems({
      gladiators: pair,
      firstTeam: 'B',
      tactics: { 'gla-a1': 'tactic-haste', 'gla-b1': 'tactic-walk' },
      activeId: 'gla-b1',
      activatedIds: [],
      expiredIds: [],
    })
    expect(emblems.map((e) => [e.gladiatorId, e.order, e.tacticId, e.mark])).toEqual([
      ['gla-b1', 1, 'tactic-walk', 'activating'],
      ['gla-a1', 2, 'tactic-haste', 'upcoming'],
    ])
  })

  it('leaves a finished Defensive Stance bright while the other tactic is already spent', () => {
    const emblems = tacticEmblems({
      gladiators: pair,
      firstTeam: 'A',
      tactics: {
        'gla-a1': 'tactic-defensive-stance',
        'gla-b1': 'tactic-counterattack',
      },
      activeId: 'gla-b1',
      activatedIds: ['gla-a1'],
      expiredIds: ['gla-b1'],
    })
    const stance = emblems.find((e) => e.gladiatorId === 'gla-a1')
    const counter = emblems.find((e) => e.gladiatorId === 'gla-b1')
    expect(stance).toMatchObject({ order: 1, mark: 'completed', expired: false })
    expect(counter).toMatchObject({ order: 2, mark: 'activating', expired: true })
  })

  it('keeps the sequence number when a fighter has no tactic to show', () => {
    const emblems = tacticEmblems({
      gladiators: pair,
      firstTeam: 'A',
      tactics: { 'gla-a1': null, 'gla-b1': 'tactic-sprint' },
      activeId: null,
      activatedIds: [],
      expiredIds: [],
    })
    expect(emblems).toEqual([
      {
        gladiatorId: 'gla-b1',
        tacticId: 'tactic-sprint',
        order: 2,
        mark: 'upcoming',
        expired: false,
      },
    ])
  })

  it('marks everyone still waiting as upcoming, and a spent tactic as expired on its own', () => {
    const emblems = tacticEmblems({
      gladiators: pair,
      firstTeam: 'A',
      tactics: { 'gla-a1': 'tactic-sprint', 'gla-b1': 'tactic-footwork' },
      activeId: null,
      activatedIds: [],
      expiredIds: ['gla-a1'],
    })
    expect(emblems.map((e) => [e.mark, e.expired])).toEqual([
      ['upcoming', true],
      ['upcoming', false],
    ])
  })
})

describe('emblemsForRevealedTactics', () => {
  it('hides face-down tactics and waits until activation order is chosen', () => {
    const selections = {
      'gla-a1': { tacticId: 'tactic-defensive-stance', revealed: false },
      'gla-b1': { tacticId: 'tactic-counterattack', revealed: true },
    }
    expect(
      emblemsForRevealedTactics({
        gladiators: pair,
        firstTeam: null,
        selections,
        activeId: null,
        activatedIds: [],
      }),
    ).toEqual([])
    expect(
      emblemsForRevealedTactics({
        gladiators: pair,
        firstTeam: 'A',
        selections,
        activeId: 'gla-a1',
        activatedIds: [],
      }),
    ).toEqual([
      {
        gladiatorId: 'gla-b1',
        tacticId: 'tactic-counterattack',
        order: 2,
        mark: 'upcoming',
        expired: false,
      },
    ])
  })

  it('keeps a revealed Defensive Stance bright after that gladiator has acted', () => {
    const emblems = emblemsForRevealedTactics({
      gladiators: pair,
      firstTeam: 'A',
      selections: {
        'gla-a1': { tacticId: 'tactic-defensive-stance', revealed: true },
        'gla-b1': { tacticId: 'tactic-sprint', revealed: true },
      },
      activeId: 'gla-b1',
      activatedIds: ['gla-a1'],
    })
    expect(emblems.find((e) => e.gladiatorId === 'gla-a1')).toMatchObject({
      order: 1,
      mark: 'completed',
      expired: false,
    })
    expect(emblems.find((e) => e.gladiatorId === 'gla-b1')).toMatchObject({
      order: 2,
      mark: 'activating',
      expired: false,
    })
  })
})
