import { expect, it } from 'vitest'
import {
  dropSlightStops,
  lockTrayDefault,
  pressTrayFinal,
  pushTrayStop,
  stepTrayStop,
} from './trayRotation'

it('locks the current pose as the only default stop', () => {
  expect(lockTrayDefault(0.4)).toEqual({ stops: [0.4], finalized: false })
})

it('records each new E pose and ignores a stop that did not move', () => {
  const locked = lockTrayDefault(0)
  const first = pushTrayStop(locked, -0.8)
  expect(first.stops).toEqual([0, -0.8])
  expect(pushTrayStop(first, -0.8)).toBe(first)
  expect(pushTrayStop(first, -1.4).stops).toEqual([0, -0.8, -1.4])
})

it('stops adding poses after the final rotation is locked', () => {
  const cycle = { stops: [0, -0.5], finalized: true }
  expect(pushTrayStop(cycle, -1)).toBe(cycle)
})

it('locks the last pose, then a second press snaps back to default', () => {
  const drafted = { stops: [0.2, -0.4], finalized: false }
  const locked = pressTrayFinal(drafted, -1.1)
  expect(locked.snapToDefault).toBe(false)
  expect(locked.cycle).toEqual({ stops: [0.2, -0.4, -1.1], finalized: true })
  const again = pressTrayFinal(locked.cycle, -1.1)
  expect(again.snapToDefault).toBe(true)
  expect(again.cycle).toBe(locked.cycle)
})

it('drops a one-notch wheel nudge and keeps the real turns', () => {
  const saved = [
    -1.5707963267948966,
    -1.6580627893946138,
    -2.0943951023931957,
    -2.617993877991494,
    -7.330382858376178,
  ]
  expect(dropSlightStops(saved)).toEqual([
    saved[0],
    saved[2],
    saved[3],
    saved[4],
  ])
  const real = [saved[0]!, saved[2]!]
  expect(dropSlightStops(real)).toBe(real)
})

it('walks E through the stops and returns to default after the final one', () => {
  expect(stepTrayStop(4, 0, 1)).toBe(1)
  expect(stepTrayStop(4, 3, 1)).toBe(0)
  expect(stepTrayStop(4, 0, -1)).toBe(3)
})
