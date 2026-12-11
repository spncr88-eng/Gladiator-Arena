import { expect, it } from 'vitest'
import {
  ENEMY_TURN_HOLD,
  enemyTurnDone,
  enemyTurnDuration,
  enemyTurnYaw,
  yawAlong,
  yawDelta,
} from './smoothYaw'

it('turns the short way', () => {
  const from = 3
  const to = -3
  expect(Math.abs(yawDelta(from, to))).toBeLessThan(1)
  expect(yawAlong(from, to, 0)).toBeCloseTo(from)
  const end = yawAlong(from, to, 1)
  expect(Math.atan2(Math.sin(end - to), Math.cos(end - to))).toBeCloseTo(0)
})

it('holds the landing facing, then finishes on the enemy', () => {
  const from = 0
  const to = Math.PI / 2
  const duration = enemyTurnDuration(from, to)
  expect(enemyTurnYaw(from, to, 0)).toBeCloseTo(from)
  expect(enemyTurnYaw(from, to, ENEMY_TURN_HOLD)).toBeCloseTo(from)
  const mid = enemyTurnYaw(from, to, ENEMY_TURN_HOLD + duration * 0.5)
  expect(mid).toBeGreaterThan(from + 0.2)
  expect(mid).toBeLessThan(to)
  expect(enemyTurnDone(from, to, ENEMY_TURN_HOLD + duration)).toBe(true)
  const end = enemyTurnYaw(from, to, ENEMY_TURN_HOLD + duration)
  expect(Math.atan2(Math.sin(end - to), Math.cos(end - to))).toBeCloseTo(0)
})
