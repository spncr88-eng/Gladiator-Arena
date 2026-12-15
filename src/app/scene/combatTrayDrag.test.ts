import { expect, it } from 'vitest'
import { combatTrayPoseAt } from '../../rules/combatTrayGlide'
import { startCombatTrayDrag, moveCombatTrayDrag, releaseCombatTrayDrag } from './combatTrayDrag'
import { DEFAULT_TRAY_MOMENTUM, planFloatingRelease, trayGlidePoint } from './trayGlide'
import { LINKED_TRAY_POSITION_LIMIT } from '../../data/tabletopDimensions'

it('gives either joined tray 60% of the single tray glide speed and distance with current tuning', () => {
  for (const grabZ of [-1.28, 1.28]) {
    const session = startCombatTrayDrag(1, { x: 0, z: grabZ }, { x: 0, z: 0, yaw: .3 }, 10)
    moveCombatTrayDrag(session, { x: .25, z: grabZ }, 10.04)
    moveCombatTrayDrag(session, { x: .5, z: grabZ }, 10.08)
    const tuning = { ...DEFAULT_TRAY_MOMENTUM, decelExponent: 1.5, swipeEnabled: true }
    const plan = releaseCombatTrayDrag(session, true, tuning, 10.08, .2)!
    const single = planFloatingRelease(session.samples, session.pose, tuning, 10.08, .5)!
    expect(plan).toEqual({ ...single, distance: single.distance * .6 })
    expect(plan.distance).toBeGreaterThan(0)
    for (const now of [10.08, 10.2, 10.5, 12]) {
      const point = trayGlidePoint(plan, now)
      const singlePoint = trayGlidePoint(single, now)
      expect(point.x - session.pose.x).toBeCloseTo((singlePoint.x - session.pose.x) * .6)
      expect(point.z - session.pose.z).toBeCloseTo((singlePoint.z - session.pose.z) * .6)
      expect(combatTrayPoseAt({ pose: session.pose, glide: plan }, now * 1000)).toEqual({ x: point.x, z: point.z, yaw: .3 })
    }
    expect(releaseCombatTrayDrag(session, false, tuning, 10.08, .2)).toBeNull()
    // Holding still before letting go must not reuse an earlier push.
    moveCombatTrayDrag(session, { x: .5, z: grabZ }, 11)
    expect(releaseCombatTrayDrag(session, true, tuning, 11, .2)).toBeNull()
  }
})

it('stops at the first boundary and lets a new grab continue from the visible position', () => {
  const edge = LINKED_TRAY_POSITION_LIMIT
  const motion = { pose: { x: edge - 1, z: 0, yaw: 0 }, glide: {
    originX: edge - 1, originZ: 0, dirX: Math.SQRT1_2, dirZ: Math.SQRT1_2,
    distance: 10, duration: 1, startedAt: 0, exponent: 2,
  } }
  for (const now of [500, 2000]) {
    const pose = combatTrayPoseAt(motion, now)
    expect(pose.x).toBeCloseTo(edge)
    expect(pose.z).toBeCloseTo(1)
    expect(pose.yaw).toBe(0)
  }
  const current = combatTrayPoseAt(motion, 500)
  const session = startCombatTrayDrag(2, { x: 5, z: 1 }, current, .5)
  expect(moveCombatTrayDrag(session, { x: 4, z: 1 }, .6)).toEqual({ x: edge - 1, z: 1, yaw: 0 })
})

it('allows dragging and gliding completely outside the arena onto the surrounding table', () => {
  const session = startCombatTrayDrag(1, { x: 0, z: 0 }, { x: 0, z: 0, yaw: 0 }, 0)
  expect(moveCombatTrayDrag(session, { x: 9, z: -8 }, .1)).toEqual({ x: 9, z: -8, yaw: 0 })
  const glide = { originX: 7, originZ: 0, dirX: 1, dirZ: 0, distance: 2, duration: 1, startedAt: 0, exponent: 2 }
  expect(combatTrayPoseAt({ pose: session.pose, glide }, 1500)).toEqual({ x: 9, z: 0, yaw: 0 })
})
