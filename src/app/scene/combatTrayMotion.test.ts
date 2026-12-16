import { expect, it, vi } from 'vitest'
import type { CombatExchange } from '../../rules/combatExchange'
import { CombatTrayMotion } from './combatTrayMotion'

const exchange: CombatExchange = { stage: 'attack', startedAt: 0, busyUntil: 0,
  attackDice: [], armorDice: [], armorRolled: false, dodgeUsed: false, selection: null,
  pose: { x: 0, z: 0, yaw: 0 }, events: [] }

it('follows every pointer sample immediately without updating match state during a local drag', () => {
  const motion = new CombatTrayMotion(), send = vi.fn()
  motion.begin(exchange.pose, 1, 0, send)
  for (let i = 1; i <= 500; i++) {
    const pose = { x: i / 100, z: 1, yaw: 0 }
    motion.move(pose, 1, i * 2, false, send)
    expect(motion.poseAt(exchange, i * 2)).toEqual(pose)
    // An unrelated render or stale network response cannot pull either tray backward.
    motion.acknowledge(exchange)
    expect(motion.poseAt(exchange, i * 2)).toEqual(pose)
  }
  expect(send).toHaveBeenCalledTimes(1)
  const pose = motion.poseAt(exchange, 1000)
  motion.release(pose, null, 1, 1000, send)
  expect(send).toHaveBeenCalledTimes(2)
  expect(send).toHaveBeenLastCalledWith({ type: 'release-trays', attackId: 1, pose, glide: null })
  expect(motion.poseAt(exchange, 1100)).toEqual(pose)
  motion.acknowledge({ ...exchange, pose })
  expect(motion.poseAt({ ...exchange, pose }, 1200)).toEqual(pose)
})

it('bounds network traffic while keeping local motion immediate, and flushes the visible pose for X', () => {
  const motion = new CombatTrayMotion(), send = vi.fn()
  motion.begin(exchange.pose, 1, 0, send)
  for (let i = 1; i <= 500; i++) motion.move({ x: i / 100, z: 0, yaw: 0 }, 1, i * 2, true, send)
  expect(send).toHaveBeenCalledTimes(11)
  expect(motion.poseAt(exchange, 1000)).toEqual({ x: 5, z: 0, yaw: 0 })
  motion.flush(exchange, 1, 1000, send)
  expect(send).toHaveBeenLastCalledWith({ type: 'move-trays', attackId: 1, pose: { x: 5, z: 0, yaw: 0 } })
  expect(motion.dragging).toBe(false)
})

it('animates a release before acknowledgment and drops prediction on interruption or rejection', () => {
  const motion = new CombatTrayMotion(), send = vi.fn()
  const glide = { originX: 0, originZ: 0, dirX: 1, dirZ: 0, distance: 1, duration: 1, startedAt: 1, exponent: 2 }
  motion.release(exchange.pose, glide, 1, 1000, send)
  motion.acknowledge(exchange)
  expect(motion.poseAt(exchange, 1500).x).toBeCloseTo(.875)
  motion.reset()
  expect(motion.poseAt(exchange, 1600)).toEqual(exchange.pose)
  motion.release(exchange.pose, glide, 1, 1000, send)
  expect(motion.poseAt(exchange, 3100)).toEqual(exchange.pose)
})
