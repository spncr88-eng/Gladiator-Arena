import { expect, it, vi } from 'vitest'
import { DEFAULT_TRAY_SLAM as settings, slamHeight, TraySlam } from './traySlam'

it('accelerates through the last interval, then recoils only above the floor', () => {
  for (const intensity of [0, 1, 2]) {
    const height = (age: number) => slamHeight({ ...settings, intensity }, age)
    expect(height(-settings.descentMs)).toBe(settings.height)
    let fall = 0
    for (let age = -settings.descentMs; age < 0; age += 5) {
      const step = height(age) - height(age + 5)
      expect(step).toBeGreaterThan(fall)
      fall = step
    }
    expect(height(0)).toBe(0)
    for (let ms = 1; ms < 75; ms++) {
      expect(height(ms)).toBeGreaterThanOrEqual(0)
      expect(height(ms)).toBeLessThanOrEqual(settings.recoil * intensity)
    }
    expect(height(75)).toBe(0)
  }
})

it('hits on separate render frames and settles once with no residual camera offset', () => {
  const done = vi.fn(), run = new TraySlam(settings, done)
  run.advance(1000)
  run.includeDice(1, 2210)
  run.includeDice(0, 1900)
  expect(run.heights).toEqual([settings.height, settings.height])
  run.advance(1264)
  expect(run.shakeY).toBe(0)
  run.advance(1267)
  expect(run.heights[0]).toBe(0)
  expect(run.heights[1]).toBeGreaterThan(0)
  expect(run.shakeY).toBe(settings.shakePx)
  run.advance(1280)
  expect(run.heights[0]).toBeGreaterThan(0)
  run.advance(1327)
  expect(run.heights[1]).toBe(0)
  expect(run.shakeY).toBeGreaterThan(2)
  expect(done).not.toHaveBeenCalled()
  run.advance(1400)
  expect(run.heights).toEqual([0, 0])
  expect([run.shakeX, run.shakeY]).toEqual([0, 0])
  expect(done).not.toHaveBeenCalled()
  run.advance(3269)
  expect(done).not.toHaveBeenCalled()
  run.advance(3270)
  run.advance(3400)
  expect(done).toHaveBeenCalledOnce()
})
