import { expect, it } from 'vitest'
import { COMBAT_RETURN_MS, COMBAT_TRAY_HOME_SECONDS, COMBAT_TRAY_RETURN_SECONDS, COMBAT_TRAY_SEPARATE_SECONDS, COMBAT_TRAY_RETURN_PAUSE_SECONDS } from '../../data/combatTiming'
import { combatTrayHomeFlightTime, combatTrayHomeStart, combatTrayReturnFrame } from './combatTrayReturn'
import { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START, ATTACK_TRAY_LOW_DESCENT_START,
  attackTrayFlightFrame, flightClearsWalls, homeTrayFlightPose, type TrayFlightPose } from './attackTrayFlight'
import { DEFAULT_TRAY_SOUND } from './trayFlySound'
import { CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import { attackTrayAnchor, attackTrayParams } from './attackTrayHover'
import { DEFAULT_FLOATING_TRAY } from '../dice/floatingTray/floatingTrayTypes'

const { width, depth } = { ...DEFAULT_FLOATING_TRAY, ...attackTrayParams('#fff') }
const tileY = attackTrayAnchor('A', 0, 0).y
const axes = (yaw: number) => [[Math.cos(yaw), -Math.sin(yaw)], [Math.sin(yaw), Math.cos(yaw)]]
function overlaps(a: TrayFlightPose, b: TrayFlightPose) {
  const extent = (pose: TrayFlightPose, axis: number[]) => {
    const [u, v] = axes(pose.yaw)
    return width / 2 * Math.abs(u[0] * axis[0] + u[1] * axis[1]) + depth / 2 * Math.abs(v[0] * axis[0] + v[1] * axis[1])
  }
  return [...axes(a.yaw), ...axes(b.yaw)].every(axis =>
    Math.abs((a.x - b.x) * axis[0] + (a.z - b.z) * axis[1]) < extent(a, axis) + extent(b, axis) - 1e-7)
}

it('keeps the actual tray footprints apart through separation, turning and the flight home', () => {
  const teams = Object.keys(CHARACTER_MAT_PLACEMENTS) as MatPlayer[]
  for (const attacker of teams) for (const defender of teams.filter(team => team !== attacker)) {
    const a = CHARACTER_MAT_PLACEMENTS[attacker], b = CHARACTER_MAT_PLACEMENTS[defender]
    const alignment = Math.atan2(a.x - b.x, a.z - b.z)
    const homes = [homeTrayFlightPose(attacker, tileY)!, homeTrayFlightPose(defender, tileY)!]
    for (const rotation of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const yaw = alignment + rotation
      for (const [x, z] of [[0, 0], [-6, 6], [6, -6]]) {
        const starts = [1, -1].map(side => ({ x: x + Math.sin(yaw) * side * depth / 2,
          z: z + Math.cos(yaw) * side * depth / 2, yaw, bodyY: 2.15 }))
        for (let frame = 0; frame <= 180; frame++) {
          const elapsed = frame / 180 * COMBAT_TRAY_RETURN_SECONDS
          const poses = starts.map((start, index) => combatTrayReturnFrame(start, homes[index], index === 0 ? 1 : -1, alignment, width, depth, elapsed, tileY))
          expect(overlaps(poses[0], poses[1]), `${attacker}/${defender}, rotation ${rotation}, t=${elapsed}`).toBe(false)
          poses.forEach((pose, index) => {
            expect(flightClearsWalls(pose, tileY)).toBe(true)
            // Lower only after reaching the home board, never before departure.
            if (pose.bodyY < starts[index].bodyY - 1e-7) {
              expect(pose.x).toBeCloseTo(homes[index].x)
              expect(pose.z).toBeCloseTo(homes[index].z)
            }
          })
          if (elapsed <= COMBAT_TRAY_SEPARATE_SECONDS) poses.forEach(pose => expect(pose.yaw).toBe(yaw))
          if (frame === 180) poses.forEach((pose, index) => {
            expect(pose.x).toBeCloseTo(homes[index].x)
            expect(pose.z).toBeCloseTo(homes[index].z)
            expect(pose.bodyY).toBeCloseTo(homes[index].bodyY)
            expect(Math.cos(pose.yaw - homes[index].yaw)).toBeCloseTo(1)
          })
        }
      }
    }
  }
})

it('holds still after separation, then starts the normal flight home', () => {
  const yaw = Math.PI / 2
  const start = { x: depth / 2, z: 0, yaw, bodyY: 2.15 }
  const home = homeTrayFlightPose('B', tileY)!
  const frame = (elapsed: number) => combatTrayReturnFrame(start, home, 1, yaw, width, depth, elapsed, tileY)
  const separated = frame(COMBAT_TRAY_SEPARATE_SECONDS)
  const paused = frame(COMBAT_TRAY_SEPARATE_SECONDS + COMBAT_TRAY_RETURN_PAUSE_SECONDS / 2)
  expect(paused).toEqual(separated)
  const departing = frame(COMBAT_TRAY_SEPARATE_SECONDS + COMBAT_TRAY_RETURN_PAUSE_SECONDS + 0.1)
  expect(Math.hypot(departing.x - home.x, departing.z - home.z))
    .toBeLessThan(Math.hypot(separated.x - home.x, separated.z - home.z))
  expect(departing.yaw).not.toBe(separated.yaw)
  expect(departing.bodyY).toBe(start.bodyY)
})

it('uses the original crossing speed and sound clock after backing away', () => {
  const home = homeTrayFlightPose('B', tileY)!
  const preparation = ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS
  expect(COMBAT_TRAY_HOME_SECONDS).toBeCloseTo(ATTACK_TRAY_FLIGHT_SECONDS - preparation)
  for (const rotation of [0, Math.PI / 2, Math.PI]) {
    const alignment = Math.PI / 2, yaw = alignment + rotation
    const start = { x: Math.sin(yaw) * depth / 2, z: Math.cos(yaw) * depth / 2, yaw, bodyY: 2.15 }
    const departure = combatTrayHomeStart(yaw, alignment)
    const frame = (elapsed: number) => combatTrayReturnFrame(start, home, 1, alignment, width, depth, elapsed, tileY)
    const cleared = frame(departure)
    expect(combatTrayHomeFlightTime(yaw, alignment, departure)).toBeCloseTo(DEFAULT_TRAY_SOUND.flyBackStart)
    for (let step = 0; step <= 40; step++) {
      const seconds = step / 40 * COMBAT_TRAY_HOME_SECONDS
      const actual = frame(departure + seconds)
      const original = attackTrayFlightFrame(cleared, home, (preparation + seconds) / ATTACK_TRAY_FLIGHT_SECONDS, tileY)
      expect(actual.x).toBeCloseTo(original.x)
      expect(actual.z).toBeCloseTo(original.z)
    }
    const landing = departure + ATTACK_TRAY_LOW_DESCENT_START * ATTACK_TRAY_FLIGHT_SECONDS - preparation
    expect(frame(landing).bodyY).toBeCloseTo(start.bodyY)
    expect(frame(landing + 0.02).bodyY).toBeLessThan(start.bodyY)
    expect(frame(departure + COMBAT_TRAY_HOME_SECONDS).bodyY).toBeCloseTo(home.bodyY)
  }
})

it('keeps combat open until the trays and the final staggered die have returned', () => {
  expect(COMBAT_RETURN_MS / 1000).toBeGreaterThan(COMBAT_TRAY_RETURN_SECONDS + 1.05 + .36)
})
