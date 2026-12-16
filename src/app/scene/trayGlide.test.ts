import { describe, expect, it } from 'vitest'
import {
  CURRENT_GLIDE_FEEL,
  DEFAULT_TRAY_MOMENTUM,
  EXPERIMENT_GLIDE_FEEL,
  cubicEaseOut,
  glideDecelProgress,
  glideDurationForRelease,
  glideWithinBounds,
  planFloatingRelease,
  planTrayGlide,
  sampleReleaseVelocity,
  sanitizeTrayMomentum,
  snapGlideToScreen,
  snapGlideToTray,
  snapToEightWay,
  trayGlidePoint,
  type GlideSample,
  type TrayMomentumTuning,
} from './trayGlide'

function sweep(speed: number): { samples: GlideSample[]; now: number } {
  const dt = 0.05
  return {
    samples: [
      { x: 0, z: 0, time: 1 },
      { x: speed * dt, z: 0, time: 1 + dt },
    ],
    now: 1 + dt,
  }
}

describe('floating tray momentum', () => {
  it('stays put when the mouse has stopped', () => {
    const samples: GlideSample[] = [
      { x: 0, z: 0, time: 1 },
      { x: 3, z: 1, time: 1.2 },
      { x: 3, z: 1, time: 1.45 },
    ]
    expect(sampleReleaseVelocity(samples, DEFAULT_TRAY_MOMENTUM, 1.45)).toEqual({ x: 0, z: 0 })
  })

  it('stays put when the recent motion is only a twitch', () => {
    const gesture = sweep(DEFAULT_TRAY_MOMENTUM.minReleaseSpeed * 0.4)
    expect(sampleReleaseVelocity(gesture.samples, DEFAULT_TRAY_MOMENTUM, gesture.now)).toEqual({ x: 0, z: 0 })
  })

  it('inherits a fraction of the release speed with a linear throw response', () => {
    const gesture = sweep(10)
    const velocity = sampleReleaseVelocity(gesture.samples, { ...DEFAULT_TRAY_MOMENTUM, throwResponse: 1 }, gesture.now)
    expect(velocity.z).toBeCloseTo(0)
    expect(velocity.x).toBeCloseTo(10 * DEFAULT_TRAY_MOMENTUM.velocityMultiplier)
  })

  it('sends a faster release farther and longer than a gentler one', () => {
    const tuning = { ...DEFAULT_TRAY_MOMENTUM, throwResponse: 1 }
    const gentleVelocity = sampleReleaseVelocity(sweep(3).samples, tuning, sweep(3).now)
    const flickVelocity = sampleReleaseVelocity(sweep(18).samples, tuning, sweep(18).now)
    const gentleDuration = glideDurationForRelease(Math.hypot(gentleVelocity.x, gentleVelocity.z), tuning)
    const flickDuration = glideDurationForRelease(Math.hypot(flickVelocity.x, flickVelocity.z), tuning)
    const gentle = planTrayGlide({ x: 0, z: 0 }, gentleVelocity, gentleDuration, 0)
    const flick = planTrayGlide({ x: 0, z: 0 }, flickVelocity, flickDuration, 0)
    expect(gentleDuration).toBeGreaterThan(tuning.glideDuration * 0.2)
    expect(gentleDuration).toBeLessThan(tuning.glideDuration * 0.5)
    expect(flickDuration).toBeGreaterThan(gentleDuration * 2)
    expect(flickDuration).toBeLessThan(tuning.glideDuration)
    expect(gentle?.distance).toBeGreaterThan(0)
    expect(flick!.distance).toBeGreaterThan(gentle!.distance * 8)
  })

  it('uses the full duration for a throw at the speed cap', () => {
    const tuning = DEFAULT_TRAY_MOMENTUM
    const full = tuning.maxReleaseSpeed * tuning.velocityMultiplier
    expect(glideDurationForRelease(full, tuning)).toBeCloseTo(tuning.glideDuration)
    expect(glideDurationForRelease(full * 0.5, tuning)).toBeGreaterThan(tuning.glideDuration * 0.4)
    expect(glideDurationForRelease(full * 0.5, tuning)).toBeLessThan(tuning.glideDuration * 0.8)
  })

  it('does not let a flick exceed the speed cap', () => {
    const tuning = { ...DEFAULT_TRAY_MOMENTUM, maxReleaseSpeed: 12 }
    const velocity = sampleReleaseVelocity(sweep(40).samples, tuning, sweep(40).now)
    expect(velocity.x).toBeCloseTo(12 * tuning.velocityMultiplier)
  })

  it('covers a distance set by the inherited speed over the glide duration', () => {
    const plan = planTrayGlide({ x: 1, z: 2 }, { x: 6, z: 0 }, 1.55, 10)
    expect(plan?.distance).toBeCloseTo((6 * 1.55) / 3)
    expect(plan?.dirX).toBeCloseTo(1)
    const start = trayGlidePoint(plan!, 10)
    const end = trayGlidePoint(plan!, 11.55)
    expect(start.x).toBeCloseTo(1)
    expect(start.done).toBe(false)
    expect(end.x).toBeCloseTo(1 + plan!.distance)
    expect(end.done).toBe(true)
  })

  it('eases out, covering most of the distance in the first half', () => {
    expect(cubicEaseOut(0)).toBe(0)
    expect(cubicEaseOut(1)).toBe(1)
    expect(cubicEaseOut(0.5)).toBeCloseTo(1 - 0.5 ** 3)
    const plan = planTrayGlide({ x: 0, z: 0 }, { x: 3, z: 0 }, 1.55, 0)!
    const mid = trayGlidePoint(plan, 0.775)
    expect(mid.x).toBeGreaterThan(plan.distance * 0.5)
  })

  it('locks a push to straight, vertical, or 45 degrees without changing its speed', () => {
    const straight = snapToEightWay(Math.cos(0.15), Math.sin(0.15))
    expect(straight.y).toBeCloseTo(0)
    expect(straight.x).toBeCloseTo(1)

    const diagonal = snapToEightWay(Math.cos(0.7), Math.sin(0.7))
    expect(diagonal.x).toBeCloseTo(Math.SQRT1_2)
    expect(diagonal.y).toBeCloseTo(Math.SQRT1_2)

    const vertical = snapToEightWay(Math.cos(1.4), Math.sin(1.4))
    expect(vertical.x).toBeCloseTo(0)
    expect(vertical.y).toBeCloseTo(1)

    const snapped = snapGlideToScreen({ x: 4, z: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 })
    expect(Math.hypot(snapped.x, snapped.z)).toBeCloseTo(Math.hypot(4, 1))
    expect(snapped.z).toBeCloseTo(0)
    expect(snapped.x).toBeGreaterThan(0)
  })

  it('glides along the tray sides and corners, and turns with the tray', () => {
    const pushAngle = (-10 * Math.PI) / 180
    const push = { x: Math.cos(pushAngle), z: Math.sin(pushAngle) }
    const flat = snapGlideToTray(push, 0)
    expect(flat.x).toBeCloseTo(1)
    expect(flat.z).toBeCloseTo(0)

    const yaw = (20 * Math.PI) / 180
    const turned = snapGlideToTray(push, yaw)
    expect(turned.x).toBeCloseTo(Math.cos(-yaw))
    expect(turned.z).toBeCloseTo(Math.sin(-yaw))

    const corner = snapGlideToTray({ x: Math.cos(0.7), z: Math.sin(0.7) }, 0)
    expect(corner.x).toBeCloseTo(Math.SQRT1_2)
    expect(corner.z).toBeCloseTo(Math.SQRT1_2)
  })

  it('stops at the table edge instead of sliding along it', () => {
    const bounded = glideWithinBounds({ x: 5, z: 1 }, (x, z) => ({ x: Math.min(x, 2), z }))
    expect(bounded.blocked).toBe(true)
    expect(bounded.place).toEqual({ x: 2, z: 1 })
  })
})

function line(x0: number, x1: number, t0: number, t1: number, steps = 6): GlideSample[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const u = index / steps
    return { x: x0 + (x1 - x0) * u, z: 0, time: t0 + (t1 - t0) * u }
  })
}

describe('experimental tray glide', () => {
  it('fills missing saved fields with the approved hybrid glide', () => {
    expect(sanitizeTrayMomentum({ sampleWindow: 0.09, velocityMultiplier: 0.43 })).toMatchObject(EXPERIMENT_GLIDE_FEEL)
    expect(sanitizeTrayMomentum({ sampleWindow: 0.09 }).swipeEnabled).toBe(false)
  })

  it('matches the current coast when the experiment controls are at their baseline', () => {
    const gesture = sweep(10)
    const tuning = { ...DEFAULT_TRAY_MOMENTUM, ...CURRENT_GLIDE_FEEL }
    const velocity = sampleReleaseVelocity(gesture.samples, tuning, gesture.now)
    const duration = glideDurationForRelease(Math.hypot(velocity.x, velocity.z), tuning)
    const legacy = planTrayGlide({ x: 0, z: 0 }, velocity, duration, gesture.now)
    const next = planFloatingRelease(gesture.samples, { x: 0, z: 0 }, tuning, gesture.now, 0)
    expect(next?.distance).toBeCloseTo(legacy!.distance)
    expect(next?.duration).toBeCloseTo(legacy!.duration)
    expect(next?.exponent).toBe(2)
    expect(glideDecelProgress(0.5, 2)).toBeCloseTo(cubicEaseOut(0.5))
  })

  it('spreads the same throw differently without changing its distance', () => {
    const speed = DEFAULT_TRAY_MOMENTUM.maxReleaseSpeed * DEFAULT_TRAY_MOMENTUM.velocityMultiplier
    const duration = DEFAULT_TRAY_MOMENTUM.glideDuration
    const plans = [2, 1.5, 1].map((exponent) => planTrayGlide({ x: 0, z: 0 }, { x: speed, z: 0 }, duration, 0, exponent)!)
    expect(plans[1]!.distance).toBeCloseTo(plans[0]!.distance)
    expect(plans[2]!.distance).toBeCloseTo(plans[0]!.distance)
    const mid = plans.map((plan) => trayGlidePoint(plan, duration * 0.5).x)
    expect(mid[1]).toBeLessThan(mid[0]!)
    expect(mid[2]).toBeLessThan(mid[1]!)
    expect(mid[2]).toBeGreaterThan(plans[0]!.distance * 0.5)
    expect(glideDecelProgress(0.5, 1.5)).toBeCloseTo(1 - 0.5 ** 2.5)
    expect(glideDecelProgress(0.5, 1)).toBeCloseTo(0.75)
  })

  it('gives a medium push more travel and leaves a max-speed throw where it was', () => {
    const at = (pointerSpeed: number, throwResponse: number) => {
      const tuning: TrayMomentumTuning = { ...DEFAULT_TRAY_MOMENTUM, throwResponse }
      const gesture = sweep(pointerSpeed)
      const velocity = sampleReleaseVelocity(gesture.samples, tuning, gesture.now)
      const duration = glideDurationForRelease(Math.hypot(velocity.x, velocity.z), tuning)
      return planTrayGlide({ x: 0, z: 0 }, velocity, duration, 0)!.distance
    }
    expect(at(8, 1.5)).toBeGreaterThan(at(8, 1) * 1.2)
    expect(at(8, 1.5)).toBeLessThan(at(24, 1))
    expect(at(40, 1.5)).toBeCloseTo(at(40, 1))
    expect(at(3, 1.5)).toBeLessThan(at(8, 1.5))
    expect(at(8, 1.5)).toBeLessThan(at(18, 1.5))
  })

  it('adds swipe speed for a long push and ignores motion before a stop or a turn', () => {
    const flickDistance = 12 * 0.09
    const tuning: TrayMomentumTuning = {
      ...DEFAULT_TRAY_MOMENTUM,
      ...EXPERIMENT_GLIDE_FEEL,
      throwResponse: 1,
      decelExponent: 2,
      swipeEnabled: true,
      swipeBonus: 0.2,
      swipeReach: 4,
    }
    const now = 2.09
    const flick = line(0, flickDistance, 2, now)
    const pushed = [...line(0, 4, 1.2, 2), ...line(4, 4 + flickDistance, 2, now)]
    const stopped = [
      ...line(0, 4, 1, 1.3),
      { x: 4, z: 0, time: 1.5 },
      ...line(4, 4 + flickDistance, 2, now),
    ]
    const turned = [
      ...line(0, 3, 1, 1.3),
      { x: 3, z: 0, time: 2 },
      { x: 3, z: flickDistance, time: now },
    ]
    const base = planFloatingRelease(flick, { x: 0, z: 0 }, { ...tuning, swipeEnabled: false }, now, 0)!
    const short = planFloatingRelease(flick, { x: 0, z: 0 }, tuning, now, 0)!
    const long = planFloatingRelease(pushed, { x: 0, z: 0 }, tuning, now, 0)!
    const afterStop = planFloatingRelease(stopped, { x: 0, z: 0 }, tuning, now, 0)!
    const afterTurn = planFloatingRelease(turned, { x: 3, z: 0 }, tuning, now, 0)!
    expect(long.distance).toBeCloseTo(base.distance * 1.2)
    expect(long.duration).toBeCloseTo(base.duration)
    expect(short.distance).toBeGreaterThan(base.distance)
    expect(short.distance).toBeLessThan(base.distance * 1.1)
    expect(afterStop.distance).toBeCloseTo(short.distance)
    expect(afterTurn.dirZ).toBeCloseTo(1)
    expect(afterTurn.distance).toBeLessThan(base.distance * 1.1)
    expect(planFloatingRelease(
      [
        { x: 0, z: 0, time: 1 },
        { x: 6, z: 0, time: 1.4 },
        { x: 6, z: 0, time: 1.7 },
      ],
      { x: 6, z: 0 },
      tuning,
      1.7,
      0,
    )).toBeNull()
  })
})
