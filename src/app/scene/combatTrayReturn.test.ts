import { expect, it } from 'vitest'
import { combatTrayLiftFraction, openingCombatTrayLift, COMBAT_TRAY_LANDING_MS } from '../../rules/combatTrayLift'
import { COMBAT_RETURN_MS, COMBAT_TRAY_HOME_SECONDS, COMBAT_TRAY_RETURN_SECONDS, COMBAT_TRAY_SEPARATE_SECONDS, COMBAT_TRAY_STEER_START_SECONDS } from '../../data/combatTiming'
import { combatTrayHomeTiming, combatTrayReturnFrame } from './combatTrayReturn'
import { ATTACK_TRAY_FLIGHT_SECONDS, ATTACK_TRAY_TRAVEL_START, combatTrayArrivalFrame,
  attackTrayFlightFrame, flightClearsWalls, homeTrayFlightPose, type TrayFlightPose } from './attackTrayFlight'
import { CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import { attackTrayAnchor, attackTrayParams } from './attackTrayHover'
import { DEFAULT_FLOATING_TRAY } from '../dice/floatingTray/floatingTrayTypes'

const { width, depth } = { ...DEFAULT_FLOATING_TRAY, ...attackTrayParams('#fff') }
const tileY = attackTrayAnchor('A', 0, 0).y
const aHome = homeTrayFlightPose('A', tileY)!
const bHome = homeTrayFlightPose('B', tileY)!
const homeAxis = Math.atan2(bHome.x - aHome.x, bHome.z - aHome.z)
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
    const homes = [homeTrayFlightPose(attacker, tileY)!, homeTrayFlightPose(defender, tileY)!]
    const alignment = Math.atan2(homes[0].x - homes[1].x, homes[0].z - homes[1].z)
    for (const rotation of [0, Math.PI / 6, -Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2]) {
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
          if (elapsed <= COMBAT_TRAY_STEER_START_SECONDS - 0.1) poses.forEach(pose => expect(pose.yaw).toBe(yaw))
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

it('clears the other tray and the arena wall through off-center passes at every seat', () => {
  const homes = (Object.keys(CHARACTER_MAT_PLACEMENTS) as MatPlayer[]).map(team => homeTrayFlightPose(team, tileY)!)
  for (const a of homes) for (const b of homes) {
    if (a === b) continue
    const axis = Math.atan2(a.x - b.x, a.z - b.z)
    for (let angle = 0; angle < 360; angle += 5) {
      const yaw = axis + angle * Math.PI / 180
      const goal = (side: number) => ({
        x: 4 + side * Math.sin(yaw) * depth / 2, z: -3 + side * Math.cos(yaw) * depth / 2, yaw, bodyY: 2.15,
      })
      const first = goal(1), second = goal(-1)
      for (let step = 0; step <= 100; step++) {
        const t = step / 100
        const left = combatTrayArrivalFrame(a, first, t, tileY, 1, b)
        const right = combatTrayArrivalFrame(b, second, t, tileY, -1, a)
        if (overlaps(left, right) || !flightClearsWalls(left, tileY) || !flightClearsWalls(right, tileY)) {
          throw new Error(`Incoming tray collision at ${angle} degrees, t=${t}`)
        }
        const elapsed = t * COMBAT_TRAY_RETURN_SECONDS
        const backA = combatTrayReturnFrame(first, a, 1, axis, width, depth, elapsed, tileY)
        const backB = combatTrayReturnFrame(second, b, -1, axis, width, depth, elapsed, tileY)
        if (overlaps(backA, backB) || !flightClearsWalls(backA, tileY) || !flightClearsWalls(backB, tileY)) {
          throw new Error(`Returning tray collision at ${angle} degrees, t=${t}`)
        }
      }
    }
  }
})

it('keeps moving smoothly from separation through the turn and launch at 60 fps', () => {
  const alignment = homeAxis
  const dt = 1 / 60
  for (const degrees of [0, 5, 30, -30, 60, -60, 70, 90, -90, 120, 150, 180]) for (const side of [1, -1]) {
    const yaw = alignment + degrees * Math.PI / 180
    const start = { x: side * Math.sin(yaw) * depth / 2, z: side * Math.cos(yaw) * depth / 2, yaw, bodyY: 2.15 }
    const home = homeTrayFlightPose(side === 1 ? 'B' : 'A', tileY)!
    const frame = (t: number) => combatTrayReturnFrame(start, home, side, alignment, width, depth, t, tileY)
    const { peak } = combatTrayHomeTiming(yaw, alignment)
    for (let t = COMBAT_TRAY_SEPARATE_SECONDS - 0.2; t < peak; t += dt) {
      const a = frame(t - dt), b = frame(t), c = frame(t + dt)
      expect(Math.hypot(c.x - b.x, c.z - b.z)).toBeGreaterThan(0.01)
      // Bound changes in the per-frame movement vector, including sideways snaps.
      expect(Math.hypot(c.x - 2 * b.x + a.x, c.z - 2 * b.z + a.z)).toBeLessThan(0.06)
      expect(b.bodyY).toBe(start.bodyY)
    }
  }
})

it('flies straight after separating on clear hex directions without a sideways correction', () => {
  for (const yaw of [Math.PI / 3, Math.PI / 2, 2 * Math.PI / 3, Math.PI]) {
    expect(combatTrayHomeTiming(yaw, homeAxis).strength).toBe(0)
    for (const side of [1, -1]) {
      const home = side === 1 ? bHome : aHome
      const start = { x: 3 + side * Math.sin(yaw) * depth / 2, z: -2 + side * Math.cos(yaw) * depth / 2, yaw, bodyY: 2.15 }
      const frame = (t: number) => combatTrayReturnFrame(start, home, side, homeAxis, width, depth, t, tileY)
      const origin = frame(COMBAT_TRAY_SEPARATE_SECONDS)
      const dx = home.x - origin.x, dz = home.z - origin.z
      for (let i = 1; i <= 15; i++) {
        const pose = frame(COMBAT_TRAY_SEPARATE_SECONDS + i / 60)
        expect((pose.x - origin.x) * dz - (pose.z - origin.z) * dx).toBeCloseTo(0, 8)
      }
    }
  }
})

it('keeps a half turn on the same side of the other tray across angle wraparound', () => {
  const sample = (yaw: number, t: number) => combatTrayReturnFrame({
    x: Math.sin(yaw) * depth / 2, z: Math.cos(yaw) * depth / 2, yaw, bodyY: 2.15,
  }, bHome, 1, homeAxis, width, depth, t, tileY)
  for (const t of [0.6, 0.9, 1.2]) {
    const a = sample(homeAxis + Math.PI, t)
    const b = sample(homeAxis - Math.PI, t)
    expect(a.x).toBeCloseTo(b.x, 8)
    expect(a.z).toBeCloseTo(b.z, 8)
  }
})

it('keeps the opposing curved lanes on return after a side swap', () => {
  const yaw = homeAxis + Math.PI
  const timing = combatTrayHomeTiming(yaw, homeAxis)
  for (const side of [1, -1]) {
    const home = side === 1 ? bHome : aHome
    const goal = { x: Math.sin(yaw) * side * depth / 2, z: Math.cos(yaw) * side * depth / 2, yaw, bodyY: 2.15 }
    const lateral = (p: TrayFlightPose) => side * (p.x * Math.cos(yaw) - p.z * Math.sin(yaw))
    for (let step = 1; step < 10; step++) {
      const u = step / 10
      const returning = combatTrayReturnFrame(goal, home, side, homeAxis, width, depth,
        COMBAT_TRAY_STEER_START_SECONDS + timing.duration * (1 - u), tileY)
      const travel = u * u * (3 - 2 * u)
      const straight = lateral(home) * (1 - travel) + lateral(goal) * travel
      expect(lateral(returning) - straight).toBeCloseTo(16 * travel * (1 - travel), 7)
      if (step >= 3 && step <= 7) expect(lateral(returning)).toBeGreaterThan(width / 2)
    }
  }
})

it('keeps the original direct flight speed and the same landing on all routes', () => {
  const home = homeTrayFlightPose('B', tileY)!
  const preparation = ATTACK_TRAY_TRAVEL_START * ATTACK_TRAY_FLIGHT_SECONDS
  const arena = openingCombatTrayLift(true, 0)!
  for (const rotation of [0, Math.PI / 2, Math.PI]) {
    const alignment = homeAxis, yaw = alignment + rotation
    const start = { x: Math.sin(yaw) * depth / 2, z: Math.cos(yaw) * depth / 2, yaw, bodyY: 2.15 }
    const { landing, unload, strength } = combatTrayHomeTiming(yaw, alignment)
    const frame = (elapsed: number) => combatTrayReturnFrame(start, home, 1, alignment, width, depth, elapsed, tileY)
    if (!strength) {
      const radius = Math.hypot(width, depth) / 2 + 0.15
      const cleared = { ...start, x: Math.sin(yaw) * radius, z: Math.cos(yaw) * radius }
      for (let step = 0; step <= 40; step++) {
        const seconds = 0.12 + step / 40 * (COMBAT_TRAY_HOME_SECONDS - 0.12)
        const actual = frame(COMBAT_TRAY_STEER_START_SECONDS + seconds)
        const original = attackTrayFlightFrame(cleared, home, (preparation + seconds) / ATTACK_TRAY_FLIGHT_SECONDS, tileY)
        expect(actual.x).toBeCloseTo(original.x)
        expect(actual.z).toBeCloseTo(original.z)
      }
    }
    expect(frame(landing).bodyY).toBeCloseTo(start.bodyY)
    expect(unload).toBeCloseTo(landing + COMBAT_TRAY_LANDING_MS / 1000)
    for (const ms of [20, 150, 300, 675, 1000, COMBAT_TRAY_LANDING_MS]) {
      const height = frame(landing + ms / 1000).bodyY
      expect((height - home.bodyY) / (start.bodyY - home.bodyY)).toBeCloseTo(combatTrayLiftFraction(arena, arena.at + ms), 8)
    }
    expect(frame(unload).bodyY).toBeCloseTo(home.bodyY)
  }
})

it('keeps combat open until the trays and the final staggered die have returned', () => {
  expect(COMBAT_RETURN_MS / 1000).toBeGreaterThan(COMBAT_TRAY_RETURN_SECONDS + 1.05 + .36)
})
