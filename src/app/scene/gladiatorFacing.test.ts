import { expect, it } from 'vitest'
import { adjacentEnemyYaw, attackFacingYaws, deploymentFacingYaw, facingForHexChange, forwardFromPreviousHex, previousAdjacentHex, stepFacingYaw } from './gladiatorFacing'

it('points a west deployment across the arena toward the east gate', () => {
  expect(deploymentFacingYaw('west')).toBeCloseTo(
    stepFacingYaw({ q: -4, r: 0 }, { q: -3, r: 0 }),
  )
})

it('points an east deployment back toward the west gate', () => {
  expect(deploymentFacingYaw('east')).toBeCloseTo(
    stepFacingYaw({ q: 4, r: 0 }, { q: 3, r: 0 }),
  )
})

it('faces the opposite gate when a fighter is placed in deployment', () => {
  expect(
    facingForHexChange({
      phase: 'deployment',
      previousPhase: 'deployment',
      team: 'A',
      seated: ['A', 'B'],
      from: { q: -1, r: 0 },
      to: { q: -4, r: 0 },
    }),
  ).toBeCloseTo(deploymentFacingYaw('west'))
  expect(
    facingForHexChange({
      phase: 'deployment',
      previousPhase: 'deployment',
      team: 'B',
      seated: ['A', 'B'],
      from: { q: 1, r: 0 },
      to: { q: 4, r: -1 },
    }),
  ).toBeCloseTo(deploymentFacingYaw('east'))
})

it('keeps looking into the arena when shifted between deployment hexes', () => {
  expect(
    facingForHexChange({
      phase: 'deployment',
      previousPhase: 'deployment',
      team: 'B',
      seated: ['A', 'B'],
      from: { q: 4, r: 0 },
      to: { q: 3, r: 1 },
    }),
  ).toBeCloseTo(deploymentFacingYaw('east'))
})

it('faces forward off the adjacent hex behind a longer move', () => {
  const from = { q: 0, r: 0 }
  const to = { q: 2, r: -1 }
  const behind = previousAdjacentHex(from, to)
  expect(behind).toEqual({ q: 1, r: 0 })
  expect(forwardFromPreviousHex(from, to)).toBeCloseTo(stepFacingYaw(behind, to))
  expect(forwardFromPreviousHex(from, to)).not.toBeCloseTo(stepFacingYaw(from, to))
  expect(
    facingForHexChange({
      phase: 'activation',
      previousPhase: 'activation',
      team: 'A',
      seated: ['A', 'B'],
      from,
      to,
    }),
  ).toBeCloseTo(stepFacingYaw(behind, to))
})

it('faces the path that was shown when another shortest walk enters from a different hex', () => {
  const from = { q: 0, r: 0 }
  const to = { q: 2, r: -1 }
  const bfsApproach = { q: 1, r: 0 }
  const shownApproach = { q: 1, r: -1 }
  expect(previousAdjacentHex(from, to)).toEqual(bfsApproach)
  expect(
    facingForHexChange({
      phase: 'activation',
      previousPhase: 'activation',
      team: 'A',
      seated: ['A', 'B'],
      from,
      to,
      enteredFrom: shownApproach,
    }),
  ).toBeCloseTo(stepFacingYaw(shownApproach, to))
  expect(stepFacingYaw(shownApproach, to)).not.toBeCloseTo(stepFacingYaw(bfsApproach, to))
})

it('faces the step when a move lands on a new hex', () => {
  const from = { q: 0, r: 0 }
  const to = { q: 1, r: -1 }
  expect(
    facingForHexChange({
      phase: 'activation',
      previousPhase: 'activation',
      team: 'A',
      seated: ['A', 'B'],
      from,
      to,
    }),
  ).toBeCloseTo(stepFacingYaw(from, to))
})

it('keeps the step facing when a move lands beside an enemy', () => {
  const from = { q: 0, r: 0 }
  const to = { q: 1, r: 0 }
  const beside = { q: 1, r: 1 }
  const away = { q: 4, r: 0 }
  expect(adjacentEnemyYaw(to, from, [beside, away])).toBeCloseTo(stepFacingYaw(to, beside))
  expect(
    facingForHexChange({
      phase: 'activation',
      previousPhase: 'activation',
      team: 'A',
      seated: ['A', 'B'],
      from,
      to,
    }),
  ).toBeCloseTo(stepFacingYaw(from, to))
  expect(adjacentEnemyYaw(to, from, [away])).toBeNull()
})

it('turns the attacker and the defender toward each other', () => {
  const attacker = { q: 0, r: 0 }
  const defender = { q: 1, r: 1 }
  const yaws = attackFacingYaws(attacker, defender)
  expect(yaws.attacker).toBeCloseTo(stepFacingYaw(attacker, defender))
  expect(yaws.defender).toBeCloseTo(stepFacingYaw(defender, attacker))
  expect(Math.abs(Math.atan2(Math.sin(yaws.attacker - yaws.defender), Math.cos(yaws.attacker - yaws.defender)))).toBeGreaterThan(0.5)
})

it('faces the enemy the step points toward when two are beside the landing', () => {
  const from = { q: 0, r: 0 }
  const to = { q: 1, r: 0 }
  const ahead = { q: 2, r: 0 }
  const aside = { q: 1, r: 1 }
  expect(adjacentEnemyYaw(to, from, [aside, ahead])).toBeCloseTo(stepFacingYaw(to, ahead))
})

it('faces the step when a move retreats onto the home gate', () => {
  const from = { q: -2, r: 0 }
  const to = { q: -4, r: 0 }
  const yaw = facingForHexChange({
    phase: 'activation',
    previousPhase: 'activation',
    team: 'A',
    seated: ['A', 'B'],
    from,
    to,
  })
  expect(yaw).toBeCloseTo(stepFacingYaw(from, to))
  expect(yaw).not.toBeCloseTo(deploymentFacingYaw('west'))
})

it('faces the gate when fighters are placed straight into initiation', () => {
  expect(
    facingForHexChange({
      phase: 'chooseTactic',
      previousPhase: 'table',
      team: 'A',
      seated: ['A', 'B'],
      from: { q: -1, r: 0 },
      to: { q: -4, r: 1 },
    }),
  ).toBeCloseTo(deploymentFacingYaw('west'))
  expect(
    facingForHexChange({
      phase: 'chooseTactic',
      previousPhase: null,
      team: 'B',
      seated: ['A', 'B'],
      from: null,
      to: { q: 4, r: 0 },
    }),
  ).toBeCloseTo(deploymentFacingYaw('east'))
})

it('leaves facing alone when the hex does not change', () => {
  expect(
    facingForHexChange({
      phase: 'activation',
      previousPhase: 'activation',
      team: 'A',
      seated: ['A', 'B'],
      from: { q: 1, r: 0 },
      to: { q: 1, r: 0 },
    }),
  ).toBeNull()
})
