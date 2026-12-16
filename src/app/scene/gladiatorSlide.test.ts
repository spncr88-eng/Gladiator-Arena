import { expect, it } from 'vitest'
import { ARENA_CONFIG } from '../../data'
import { createDeploymentState, legalMoves, movePath } from '../../rules'
import { createCombatPracticeState, moveInCombat, selectCombatGladiator } from './combatPractice'
import { committedSlidePath, GladiatorSlideMotion } from './gladiatorSlide'
import { hexToWorld, worldToHex } from './hexMath'
import { MOVEMENT_ANIMATION, passageHighlight } from './movementAnimationTuning'
import { stepFacingYaw } from './gladiatorFacing'
import { yawDelta } from './smoothYaw'

const bent = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: 1 }]

it('rounds a corner only inside its path hexes, turns before the corner, and lands exactly', () => {
  const offset = 0.7
  const firstYaw = stepFacingYaw(bent[0], bent[1]) + offset
  const motion = new GladiatorSlideMotion(bent, firstYaw, offset)
  const corner = hexToWorld(bent[1], ARENA_CONFIG.hexSize)
  let anticipated = false
  let previous = motion.pose
  while (!motion.done) {
    const pose = motion.advance(1 / 120)
    const hex = worldToHex(pose.x, pose.z, ARENA_CONFIG.hexSize)
    expect(bent.some(p => p.q === hex.q && p.r === hex.r)).toBe(true)
    expect(Math.abs(yawDelta(previous.yaw, pose.yaw))).toBeLessThanOrEqual(MOVEMENT_ANIMATION.rotationRadiansPerSecond / 120 + 1e-8)
    if (pose.z < corner[2] && Math.abs(yawDelta(firstYaw, pose.yaw)) > 0.02) anticipated = true
    previous = pose
  }
  expect(anticipated).toBe(true)
  expect(motion.passedAt.filter(time => time !== undefined)).toHaveLength(3)
  expect(motion.passedAt[1]).toBeLessThan(motion.passedAt[2]!)
  const final = motion.pose
  const end = hexToWorld(bent[2], ARENA_CONFIG.hexSize)
  expect(final.x).toBeCloseTo(end[0])
  expect(final.z).toBeCloseTo(end[2])
  expect(Math.abs(yawDelta(final.yaw, stepFacingYaw(bent[1], bent[2]) + offset))).toBeLessThan(0.03)
  expect(motion.done).toBe(true)
})

it('turns toward the first step while already sliding and takes the short rotation', () => {
  const heading = stepFacingYaw(bent[0], bent[1])
  const motion = new GladiatorSlideMotion(bent.slice(0, 2), heading + Math.PI * 2 - 0.2, 0)
  const pose = motion.advance(0.05)
  expect(pose.x).toBeGreaterThan(0)
  expect(pose.z).toBeGreaterThan(0)
  expect(Math.abs(yawDelta(pose.yaw, heading))).toBeLessThan(0.2)
})

it.each([bent.slice(0, 2), bent])('settles precisely into the requested facing before movement ends: %j', (...hexes) => {
  const path = hexes as typeof bent
  const target = -3.05
  const motion = new GladiatorSlideMotion(path, 3.05, 0.7)
  let previous = motion.pose.yaw
  while (!motion.done) {
    previous = motion.pose.yaw
    motion.advance(1 / 120, target)
  }
  expect(yawDelta(motion.pose.yaw, target)).toBeCloseTo(0, 10)
  expect(Math.abs(yawDelta(previous, motion.pose.yaw))).toBeLessThan(0.04)
  const landed = { ...motion.pose }
  expect(motion.advance(1, target)).toEqual(landed)
})

it('queues a second route without jumping or dropping the first route', () => {
  const motion = new GladiatorSlideMotion(bent, stepFacingYaw(bent[0], bent[1]), 0)
  const shown = { ...motion.advance(0.1) }
  expect(motion.append([bent[2], { q: 2, r: 1 }])).toBe(true)
  expect(motion.pose).toEqual(shown)
  expect(motion.advance(0.2).x).toBeGreaterThan(shown.x)
  const end = hexToWorld({ q: 2, r: 1 }, ARENA_CONFIG.hexSize)
  expect(motion.advance(10)).toMatchObject({ x: end[0], z: end[2] })
  expect(motion.append([{ q: -2, r: 0 }, { q: -1, r: 0 }])).toBe(false)
})

it('eases the whole journey, cruises through intermediate hexes, and scales timing with distance', () => {
  const path = [0, 1, 2, 3].map(q => ({ q, r: 0 }))
  const motion = new GladiatorSlideMotion(path, 0, 0)
  const duration = motion.duration
  expect(duration).toBeGreaterThanOrEqual(1.2)
  expect(duration).toBeLessThanOrEqual(1.5)
  expect(new GladiatorSlideMotion(path.slice(0, 2), 0, 0).duration).toBeLessThan(duration)
  let previous = { ...motion.pose }
  const distances: number[] = []
  for (let i = 0; i < 100; i++) {
    const pose = motion.advance(duration / 100)
    distances.push(Math.hypot(pose.x - previous.x, pose.z - previous.z))
    previous = { ...pose }
  }
  expect(distances[0]).toBeLessThan(distances[10])
  expect(distances[99]).toBeLessThan(distances[89])
  for (const distance of distances.slice(20, 80)) expect(distance).toBeCloseTo(distances[50], 6)
})

it('does not cut unrelated hexes for any neighboring turn orientation', () => {
  const neighbors = [{ q: 1, r: 0 }, { q: 0, r: 1 }, { q: -1, r: 1 }, { q: -1, r: 0 }, { q: 0, r: -1 }, { q: 1, r: -1 }]
  for (const from of neighbors) for (const to of neighbors) {
    if (from === to) continue
    const path = [from, { q: 0, r: 0 }, to]
    const motion = new GladiatorSlideMotion(path, 0, 0)
    while (!motion.done) {
      const pose = motion.advance(1 / 120)
      const hex = worldToHex(pose.x, pose.z, ARENA_CONFIG.hexSize)
      expect(path.some(p => p.q === hex.q && p.r === hex.r)).toBe(true)
    }
  }
})

it('fades passed hexes smoothly and retains the destination longer', () => {
  expect(passageHighlight(-1, false)).toBe(0)
  expect(passageHighlight(0, false)).toBe(0)
  expect(passageHighlight(0.03, false)).toBeGreaterThan(0)
  expect(passageHighlight(0.3, true)).toBeGreaterThan(passageHighlight(0.3, false))
  expect(passageHighlight(1, true)).toBe(0)
  expect(passageHighlight(1, false)).toBe(0)
})

it('lights the destination just before hex entry and keeps it visible through arrival', () => {
  const motion = new GladiatorSlideMotion(bent.slice(0, 2), 0, 0)
  const spacing = Math.sqrt(3) * ARENA_CONFIG.hexSize
  while (motion.passedAt[1] === undefined) motion.advance(1 / 120)
  const traveled = Math.hypot(motion.pose.x, motion.pose.z) / spacing
  expect(traveled).toBeGreaterThanOrEqual(0.34)
  expect(traveled).toBeLessThan(0.4)
  while (!motion.done) motion.advance(1 / 120)
  expect(passageHighlight(motion.elapsed + 0.1 - motion.passedAt[1]!, true)).toBeGreaterThan(0.6)
})

it('preserves the chosen route on an accepted move without mutating game state', () => {
  const base = createCombatPracticeState(undefined, 2)
  base.gladiators[0].position = bent[0]
  const state = selectCombatGladiator(base, base.gladiators[0].id)
  const next = moveInCombat(state, state.activeGladiatorId!, bent[2])
  const before = JSON.stringify([state, next])
  expect(committedSlidePath(state, next, state.activeGladiatorId!, bent)).toEqual(bent)
  expect(JSON.stringify([state, next])).toBe(before)
})

it('uses a legal path around occupied hexes when no local preview is available', () => {
  const base = createCombatPracticeState(undefined, 2)
  base.gladiators[0].position = { q: 0, r: 0 }
  base.gladiators[1].position = { q: 1, r: 0 }
  const state = selectCombatGladiator(base, base.gladiators[0].id)
  const to = { q: 2, r: 0 }
  const next = moveInCombat(state, state.activeGladiatorId!, to)
  const path = committedSlidePath(state, next, state.activeGladiatorId!)
  expect(path).toEqual(movePath(state, state.activeGladiatorId!, to))
  expect(path).not.toContainEqual({ q: 1, r: 0 })
})

it('does not animate rejected moves, selection, deployment or reset jumps', () => {
  const base = createCombatPracticeState(undefined, 2)
  const id = base.gladiators[0].id
  const state = selectCombatGladiator(base, id)
  expect(committedSlidePath(base, state, id)).toBeNull()
  expect(committedSlidePath(state, state, id)).toBeNull()
  const next = moveInCombat(state, id, legalMoves(state, id)[0])
  expect(committedSlidePath(next, base, id)).toBeNull()
  expect(committedSlidePath(state, createDeploymentState(undefined, 2), id)).toBeNull()
})
