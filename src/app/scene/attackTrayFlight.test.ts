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
  flightClearsWalls,
  homeTrayFlightPose,
} from './attackTrayFlight'
import { tileSurfaceY } from './beveledHexGeometry'
import { ARENA_CONFIG } from '../../data'

const tileY = tileSurfaceY(ARENA_CONFIG.hexSize)

describe('attack tray flight', () => {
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
