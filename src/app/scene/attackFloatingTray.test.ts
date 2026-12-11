import { describe, expect, it } from 'vitest'
import { DEFAULT_FLOATING_TRAY } from '../dice/floatingTray'
import {
  ATTACK_TRAY_ARENA_LIMIT,
  ATTACK_TRAY_FLOAT_HEIGHT,
  ATTACK_TRAY_SCALE,
  attackTrayAnchor,
  attackTrayParams,
  clampTraySlide,
  toggleTrayLift,
  trayMustRiseBeforeReturn,
} from './attackTrayHover'

describe('attack floating tray', () => {
  it('parks beside the attacker, toward their sheet and to their right', () => {
    const west = attackTrayAnchor('A', 0, 0)
    const east = attackTrayAnchor('B', 0, 0)
    const north = attackTrayAnchor('C', 0, 0)
    const south = attackTrayAnchor('D', 0, 0)

    expect(west.x).toBeLessThan(-1)
    expect(west.z).toBeGreaterThan(1)
    expect(east.x).toBeGreaterThan(1)
    expect(east.z).toBeLessThan(-1)
    expect(north.z).toBeLessThan(-1)
    expect(north.x).toBeLessThan(-1)
    expect(south.x).toBeGreaterThan(1)
    expect(south.z).toBeGreaterThan(1)

    for (const tray of [west, east, north, south]) {
      expect(Math.hypot(tray.x, tray.z)).toBeGreaterThan(2)
      expect(Math.hypot(tray.x, tray.z)).toBeLessThanOrEqual(ATTACK_TRAY_ARENA_LIMIT + 1e-6)
      expect(tray.floatHeight).toBe(ATTACK_TRAY_FLOAT_HEIGHT)
    }
    expect(south.glowColor).toBe('#12c24e')
    expect(west.glowColor).toBe('#c4392b')
  })

  it('stays over the arena when the attacker is already on the rim', () => {
    const tray = attackTrayAnchor('A', -6, 0)
    expect(Math.hypot(tray.x, tray.z)).toBeLessThanOrEqual(ATTACK_TRAY_ARENA_LIMIT + 1e-6)
    expect(tray.y).toBe(attackTrayAnchor('A', 0, 0).y)
  })

  it('is a little smaller than the preview tray', () => {
    const tray = attackTrayParams('#0034ff')
    expect(tray.width).toBeCloseTo(DEFAULT_FLOATING_TRAY.width * ATTACK_TRAY_SCALE)
    expect(tray.depth).toBeCloseTo(DEFAULT_FLOATING_TRAY.depth * ATTACK_TRAY_SCALE)
    expect(tray.width!).toBeLessThan(DEFAULT_FLOATING_TRAY.width)
    expect(tray.floatHeight).toBe(ATTACK_TRAY_FLOAT_HEIGHT)
  })

  it('lands on X and lifts back up on the next X', () => {
    expect(toggleTrayLift(1)).toBe(0)
    expect(toggleTrayLift(0)).toBe(1)
  })

  it('rises to hover height before flying home from the stone', () => {
    expect(trayMustRiseBeforeReturn(0, 0)).toBe(true)
    expect(trayMustRiseBeforeReturn(0.4, 0)).toBe(true)
    expect(trayMustRiseBeforeReturn(0.9, 1)).toBe(true)
    expect(trayMustRiseBeforeReturn(1, 1)).toBe(false)
  })

  it('slides across the table without a vertical component', () => {
    expect(clampTraySlide(0.4, -1.2)).toEqual({ x: 0.4, z: -1.2 })
    expect(clampTraySlide(40, -40).x).toBeLessThan(13)
    expect(clampTraySlide(40, -40).z).toBeGreaterThan(-13)
  })
})