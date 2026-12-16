import { Group, MathUtils, Quaternion, Vector3 } from 'three'
import { expect, it, vi } from 'vitest'
import { createInitialState } from '../../rules'
import { HAMMER_DEFAULTS, HammerImpact } from './hammerImpact'

it.each([20, 60, 144])('holds the rim, hits once, and settles without drifting at %i fps', fps => {
  const [a, b] = createInitialState(2).gladiators
  a.position = { q: 0, r: 0 }
  b.position = { q: 1, r: 0 }
  const direction = new Vector3(Math.sqrt(3) / 2, 0, .5)
  const tilt = (node: Group) => MathUtils.radToDeg(Math.asin(
    new Vector3(0, 1, 0).applyQuaternion(node.quaternion).dot(direction)))
  const attacker = new Group(), defender = new Group()
  const contact = vi.fn()
  const motion = new HammerImpact(contact)
  const pulls: number[] = [], rocks: number[] = []
  motion.start(a, b)
  for (let frame = 0; frame < fps * 2; frame++) {
    const wasHit = contact.mock.calls.length
    motion.pose(defender, b.id, .37, frame / fps)
    motion.pose(attacker, a.id, .4, frame / fps)
    const pull = tilt(attacker), rock = tilt(defender)
    pulls.push(pull)
    rocks.push(rock)
    if (contact.mock.calls.length !== wasHit) {
      expect(pull).toBeCloseTo(14)
      expect(rock).toBe(0)
      const front = direction.clone().multiplyScalar(.4).applyQuaternion(attacker.quaternion).add(attacker.position)
      expect(front.dot(direction)).toBeCloseTo(.4 + HAMMER_DEFAULTS.lunge)
    }
    if (rock !== 0) {
      const rim = direction.clone().multiplyScalar(Math.sign(rock) * .37)
      expect(rim.clone().applyQuaternion(defender.quaternion).add(defender.position).distanceTo(rim)).toBeLessThan(1e-10)
    }
    expect(attacker.position.length() + .4).toBeLessThan(Math.sqrt(3) / 2)
  }
  expect(contact).toHaveBeenCalledTimes(1)
  expect(Math.min(...pulls)).toBeCloseTo(-10)
  expect(Math.max(...rocks)).toBeCloseTo(18)
  const overshoot = Math.min(...rocks)
  expect(overshoot).toBeLessThan(-3)
  const bounce = Math.max(...rocks.slice(rocks.indexOf(overshoot)))
  expect(bounce).toBeGreaterThan(1)
  expect(bounce).toBeLessThan(-overshoot)
  for (const node of [attacker, defender]) {
    expect(node.position.toArray()).toEqual([0, 0, 0])
    expect(node.quaternion.equals(new Quaternion())).toBe(true)
  }
})

it('respects tuning and cancels cleanly before contact', () => {
  const [a, b] = createInitialState(2).gladiators
  const contact = vi.fn()
  const motion = new HammerImpact(contact)
  const node = new Group()
  motion.configure({ ...HAMMER_DEFAULTS, windupMs: 80, windupDegrees: 12 })
  motion.start(a, b)
  for (const time of [0, .04, .08]) motion.pose(node, a.id, .4, time)
  expect(MathUtils.radToDeg(node.quaternion.angleTo(new Quaternion()))).toBeCloseTo(12)
  motion.cancel()
  motion.pose(node, a.id, .4, 1)
  expect(node.position.length()).toBe(0)
  expect(node.quaternion.equals(new Quaternion())).toBe(true)
  expect(contact).not.toHaveBeenCalled()
})
