import { describe, expect, it } from 'vitest'
import { ATTACK_TRAY_REST, attackTrayAnchor } from './attackTrayHover'
import {
  ARENA_WALL_TOP,
  ATTACK_TRAY_TRAVEL_START,
  ATTACK_TRAY_WALL_CLEARANCE,
  attackArrivalPose,
  attackTrayFlightFrame,
  combatTrayArrivalFrame,
  COMBAT_TRAY_LOCK_START,
  COMBAT_TRAY_LOCK_END,
  trayApproachTiming,
  flightClearsWalls,
  homeTrayFlightPose,
} from './attackTrayFlight'
import { tileSurfaceY } from './beveledHexGeometry'
import { ARENA_CONFIG } from '../../data'
import { COMBAT_TRAY_STEER_START_SECONDS } from '../../data/combatTiming'
import { COMBAT_TRAY_ARRIVAL_MS } from '../../rules/combatTrayLift'
import { combatTrayHomeTiming, combatTrayReturnFrame } from './combatTrayReturn'

const tileY = tileSurfaceY(ARENA_CONFIG.hexSize)

describe('attack tray flight', () => {
  it('keeps the two preview trays apart when fighters face across or back toward their own boards', () => {
    const home = homeTrayFlightPose('A', tileY)!
    for (const team of ['B', 'C', 'D']) {
      const other = homeTrayFlightPose(team, tileY)!
      const start = Math.atan2(home.x - other.x, home.z - other.z)
      for (let direction = 0; direction < 24; direction++) {
        const yaw = start + direction * Math.PI / 12, sin = Math.sin(yaw), cos = Math.cos(yaw)
        const goal = (side: number) => attackArrivalPose({ x: 3 + side * sin * 1.28, z: 1 + side * cos * 1.28, yaw })
        const a = goal(1), b = goal(-1)
        for (let step = 36; step <= 100; step++) {
          const left = combatTrayArrivalFrame(home, a, step / 100, tileY, 1, other)
          const right = combatTrayArrivalFrame(other, b, step / 100, tileY, -1, home)
          const dx = left.x - right.x, dz = left.z - right.z
          if (step < 59) expect(Math.hypot(dx, dz)).toBeGreaterThan(Math.hypot(3.52, 2.56))
          else {
            const c = Math.cos(left.yaw), s = Math.sin(left.yaw)
            expect(Math.abs(dx * s + dz * c) >= 2.56 - 1e-6 || Math.abs(dx * c - dz * s) >= 3.52).toBe(true)
          }
        }
      }
    }
  })

  it('passes on opposite arcs and locks in the final orientation when sides are reversed', () => {
    const a = homeTrayFlightPose('A', tileY)!, b = homeTrayFlightPose('B', tileY)!
    const axis = Math.atan2(a.x - b.x, a.z - b.z)
    const yaw = axis + Math.PI
    const { seconds, reverseSeconds } = trayApproachTiming(yaw, axis)
    const { duration } = combatTrayHomeTiming(yaw, axis)
    for (const side of [1, -1]) {
      const home = side === 1 ? a : b, other = side === 1 ? b : a
      const goal = attackArrivalPose({
        x: 3 + side * Math.sin(yaw) * 1.28, z: -2 + side * Math.cos(yaw) * 1.28, yaw,
      })
      const frame = (t: number) => combatTrayArrivalFrame(home, goal, t, tileY, side, other)
      const mid = frame((reverseSeconds - COMBAT_TRAY_STEER_START_SECONDS - duration / 2) / seconds)
      const dx = mid.x - (home.x + goal.x) / 2, dz = mid.z - (home.z + goal.z) / 2
      expect(dx * Math.cos(yaw) - dz * Math.sin(yaw)).toBeCloseTo(side * 4)
      const ready = frame(1 - 0.128 / seconds)
      expect(Math.cos(ready.yaw - yaw)).toBeCloseTo(1, 8)
      expect(Math.hypot(ready.x - goal.x, ready.z - goal.z)).toBeCloseTo(0.18, 8)
      expect(frame(1)).toEqual(goal)
    }
  })

  it('mirrors the return path, rotation and whoosh in real time up to the final catch', () => {
    const a = homeTrayFlightPose('A', tileY)!, b = homeTrayFlightPose('B', tileY)!
    const axis = Math.atan2(a.x - b.x, a.z - b.z)
    for (const degrees of [90, 120, -120, 150, 180]) for (const side of [1, -1]) {
      const yaw = axis + degrees * Math.PI / 180
      const home = side === 1 ? a : b, other = side === 1 ? b : a
      const goal = attackArrivalPose({
        x: 3 + side * Math.sin(yaw) * 1.28, z: -2 + side * Math.cos(yaw) * 1.28, yaw,
      })
      const incoming = trayApproachTiming(yaw, axis)
      const back = combatTrayHomeTiming(yaw, axis)
      expect(incoming.peak + back.peak).toBeCloseTo(incoming.reverseSeconds)
      expect(COMBAT_TRAY_ARRIVAL_MS + incoming.approachDelayMs - Math.round((1.7 + incoming.lockAt) * 1000)).toBe(596)
      for (let elapsed = 0; elapsed <= incoming.reverseSeconds - 0.33; elapsed += 1 / 60) {
        const forward = combatTrayArrivalFrame(home, goal, elapsed / incoming.seconds, tileY, side, other)
        const reverse = combatTrayReturnFrame(goal, home, side, axis, 3.52, 2.56, incoming.reverseSeconds - elapsed, tileY)
        expect(forward.x).toBeCloseTo(reverse.x, 8)
        expect(forward.z).toBeCloseTo(reverse.z, 8)
        expect(forward.yaw).toBeCloseTo(reverse.yaw, 8)
      }
    }
  })

  it('preserves the same 64 ms catch and 128 ms draw on straight and curved routes', () => {
    const a = homeTrayFlightPose('A', tileY)!, b = homeTrayFlightPose('B', tileY)!
    const axis = Math.atan2(a.x - b.x, a.z - b.z)
    for (const degrees of [0, 90, -120, 180]) {
      const yaw = axis + degrees * Math.PI / 180
      const goal = attackArrivalPose({ x: 2, z: -1, yaw })
      const { seconds, lockAt } = trayApproachTiming(yaw, axis)
      for (let ms = -192; ms <= 0; ms += 4) {
        const t = (lockAt + ms / 1000) / seconds
        const pose = combatTrayArrivalFrame(a, goal, t, tileY, 1, b)
        const gap = 0.18 * (1 - Math.max(0, 1 + ms / 128) ** 2)
        expect(pose.x).toBeCloseTo(goal.x + Math.sin(yaw) * gap, 8)
        expect(pose.z).toBeCloseTo(goal.z + Math.cos(yaw) * gap, 8)
        expect(pose.bodyY).toBe(goal.bodyY)
        expect(Math.cos(pose.yaw - yaw)).toBeCloseTo(1, 8)
      }
    }
  })

  it('catches before joining, then locks level without crossing the shared seam', () => {
    for (const yaw of [0, Math.PI / 4, Math.PI / 2, Math.PI]) for (const side of [1, -1]) {
      const home = homeTrayFlightPose(side === 1 ? 'A' : 'B', tileY)!
      const goal = attackArrivalPose({ x: side * Math.sin(yaw) * 1.28, z: side * Math.cos(yaw) * 1.28, yaw })
      const frame = (t: number) => combatTrayArrivalFrame(home, goal, t, tileY, side)
      const caught = frame(0.83), ready = frame(COMBAT_TRAY_LOCK_START)
      expect(caught.x).toBeCloseTo(ready.x)
      expect(caught.z).toBeCloseTo(ready.z)
      let previousGap = Infinity
      for (let step = 0; step <= 20; step++) {
        const pose = frame(COMBAT_TRAY_LOCK_START + step / 20 * (COMBAT_TRAY_LOCK_END - COMBAT_TRAY_LOCK_START))
        const gap = ((pose.x - goal.x) * Math.sin(yaw) + (pose.z - goal.z) * Math.cos(yaw)) * side
        expect(gap).toBeGreaterThanOrEqual(-1e-7)
        expect(gap).toBeLessThanOrEqual(previousGap + 1e-7)
        expect(pose.bodyY).toBe(goal.bodyY)
        expect(Math.cos(pose.yaw - yaw)).toBeCloseTo(1)
        previousGap = gap
      }
      expect(frame(COMBAT_TRAY_LOCK_END).x).toBeCloseTo(goal.x)
      expect(frame(COMBAT_TRAY_LOCK_END).z).toBeCloseTo(goal.z)
      expect(frame(1).x).toBeCloseTo(goal.x)
      expect(frame(1).z).toBeCloseTo(goal.z)
    }
  })

  it('leaves the board tray and arrives at the hover spot', () => {
    const home = homeTrayFlightPose('B', tileY)
    const anchor = attackTrayAnchor('B', 1.2, -0.4)
    expect(home).not.toBeNull()
    if (!home) return
    const goal = attackArrivalPose({ x: anchor.x, z: anchor.z, yaw: -1.2 })
    const start = attackTrayFlightFrame(home, goal, 0, tileY)
    const end = attackTrayFlightFrame(home, goal, 1, tileY)
    expect(start.x).toBeCloseTo(home.x)
    expect(start.z).toBeCloseTo(home.z)
    expect(start.yaw).toBeCloseTo(home.yaw)
    expect(end.x).toBeCloseTo(goal.x)
    expect(end.z).toBeCloseTo(goal.z)
    expect(end.bodyY).toBeCloseTo(goal.bodyY)
    expect(end.yaw).toBeCloseTo(goal.yaw)
  })

  it('lifts above the parapet before it crosses the wall', () => {
    for (const team of ['A', 'B', 'C', 'D'] as const) {
      const home = homeTrayFlightPose(team, tileY)!
      const anchor = attackTrayAnchor(team, 0.4, -0.2)
      const goal = attackArrivalPose({ x: anchor.x, z: anchor.z, yaw: home.yaw + 2.4 })
      for (let step = 0; step <= 48; step += 1) {
        const pose = attackTrayFlightFrame(home, goal, step / 48, tileY)
        expect(flightClearsWalls(pose, tileY)).toBe(true)
      }
      const crest = attackTrayFlightFrame(home, goal, 0.5, tileY)
      expect(tileY + crest.bodyY).toBeGreaterThan(ARENA_WALL_TOP + ATTACK_TRAY_WALL_CLEARANCE)
    }
  })

  it('stays over the board until the inward slide starts', () => {
    const home = homeTrayFlightPose('A', tileY)!
    const goal = attackArrivalPose({ x: 1, z: -1, yaw: home.yaw })
    const held = attackTrayFlightFrame(home, goal, ATTACK_TRAY_TRAVEL_START, tileY)
    expect(held.x).toBeCloseTo(home.x)
    expect(held.z).toBeCloseTo(home.z)
    const moving = attackTrayFlightFrame(home, goal, ATTACK_TRAY_TRAVEL_START + 0.05, tileY)
    expect(Math.hypot(moving.x - home.x, moving.z - home.z)).toBeGreaterThan(0.01)
  })

  it('turns the short way', () => {
    const home = homeTrayFlightPose('A', tileY)!
    const goal = attackArrivalPose({ x: 0, z: 0, yaw: home.yaw + Math.PI * 2 - 0.4 })
    const mid = attackTrayFlightFrame(home, goal, 0.5, tileY)
    const delta = Math.atan2(Math.sin(mid.yaw - home.yaw), Math.cos(mid.yaw - home.yaw))
    expect(Math.abs(delta)).toBeLessThan(0.4)
  })

  it('has no board to leave for a team without a sheet', () => {
    expect(homeTrayFlightPose('E', tileY)).toBeNull()
  })

  it('flies home the same way and stays above the walls', () => {
    const home = homeTrayFlightPose('A', tileY)!
    const anchor = attackTrayAnchor('A', 0.2, 0.4)
    const hover = attackArrivalPose({ x: anchor.x, z: anchor.z, yaw: home.yaw + 0.8 })
    for (let step = 0; step <= 48; step += 1) {
      const pose = attackTrayFlightFrame(hover, home, step / 48, tileY)
      expect(flightClearsWalls(pose, tileY)).toBe(true)
    }
    const end = attackTrayFlightFrame(hover, home, 1, tileY)
    expect(end.x).toBeCloseTo(home.x)
    expect(end.z).toBeCloseTo(home.z)
    expect(end.bodyY).toBeCloseTo(home.bodyY)
  })

  it('crosses and drops like a return that already started in the air', () => {
    const home = homeTrayFlightPose('A', tileY)!
    const anchor = attackTrayAnchor('A', 0.2, 0.4)
    const floor = { x: anchor.x, z: anchor.z, bodyY: ATTACK_TRAY_REST, yaw: home.yaw }
    const hover = attackArrivalPose({ x: anchor.x, z: anchor.z, yaw: home.yaw })
    const groundCross = attackTrayFlightFrame(floor, home, ATTACK_TRAY_TRAVEL_START, tileY)
    const airCross = attackTrayFlightFrame(hover, home, ATTACK_TRAY_TRAVEL_START, tileY)
    expect(groundCross.x).toBeCloseTo(floor.x)
    expect(groundCross.z).toBeCloseTo(floor.z)
    expect(groundCross.bodyY).toBeCloseTo(airCross.bodyY)
    const groundMid = attackTrayFlightFrame(floor, home, 0.6, tileY)
    const airMid = attackTrayFlightFrame(hover, home, 0.6, tileY)
    expect(groundMid.bodyY).toBeCloseTo(airMid.bodyY)
    const groundDrop = attackTrayFlightFrame(floor, home, 0.92, tileY)
    const airDrop = attackTrayFlightFrame(hover, home, 0.92, tileY)
    expect(groundDrop.bodyY).toBeCloseTo(airDrop.bodyY)
    expect(groundDrop.bodyY).toBeLessThan(groundMid.bodyY)
    for (let step = 0; step <= 48; step += 1) {
      const t = step / 48
      if (t < ATTACK_TRAY_TRAVEL_START) continue
      const pose = attackTrayFlightFrame(floor, home, t, tileY)
      expect(flightClearsWalls(pose, tileY)).toBe(true)
    }
    const end = attackTrayFlightFrame(floor, home, 1, tileY)
    expect(end.x).toBeCloseTo(home.x)
    expect(end.z).toBeCloseTo(home.z)
    expect(end.bodyY).toBeCloseTo(home.bodyY)
  })
})
