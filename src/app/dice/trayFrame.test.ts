import { describe, expect, it } from 'vitest'
import {
  IDENTITY_TRAY_FRAME,
  TRAY,
  clampWorldToTray,
  isOutsideTray,
  trayLocalToWorld,
  trayWorldExtents,
  trayWorldToLocal,
  type TrayFrame,
} from './trayFrame'

const CORNER: TrayFrame = {
  origin: [9.372, 0.02, 5.786],
  scale: 0.92,
}

describe('trayFrame', () => {
  it('round-trips local ↔ world for the corner station frame', () => {
    const local = { x: 0.35, y: 1.15, z: -0.2 }
    const world = trayLocalToWorld(CORNER, local)
    expect(world.x).toBeCloseTo(9.372 + 0.35 * 0.92, 6)
    expect(world.y).toBeCloseTo(0.02 + 1.15 * 0.92, 6)
    expect(world.z).toBeCloseTo(5.786 - 0.2 * 0.92, 6)
    const back = trayWorldToLocal(CORNER, world)
    expect(back.x).toBeCloseTo(local.x, 6)
    expect(back.y).toBeCloseTo(local.y, 6)
    expect(back.z).toBeCloseTo(local.z, 6)
  })

  it('identity frame leaves coordinates unchanged', () => {
    const p = { x: 1.2, y: 0.8, z: -0.4 }
    expect(trayLocalToWorld(IDENTITY_TRAY_FRAME, p)).toEqual(p)
    expect(trayWorldToLocal(IDENTITY_TRAY_FRAME, p)).toEqual(p)
  })

  it('scales tray extents with the frame', () => {
    const e = trayWorldExtents(CORNER)
    expect(e.halfW).toBeCloseTo(TRAY.halfW * 0.92, 6)
    expect(e.halfD).toBeCloseTo(TRAY.halfD * 0.92, 6)
    expect(e.wallH).toBeCloseTo(TRAY.wallH * 0.92, 6)
  })

  it('detects origin-relative world points as outside the corner tray', () => {
    expect(isOutsideTray(CORNER, { x: 0, y: 1.15, z: 0 })).toBe(true)
    const inside = trayLocalToWorld(CORNER, { x: 0.1, y: 0.7, z: 0.1 })
    expect(isOutsideTray(CORNER, inside)).toBe(false)
  })

  it('clamps escaped dice back into the translated tray', () => {
    const escaped = { x: 0, y: 3, z: 0 }
    const clamped = clampWorldToTray(CORNER, escaped)
    expect(isOutsideTray(CORNER, clamped)).toBe(false)
    const local = trayWorldToLocal(CORNER, clamped)
    expect(Math.abs(local.x)).toBeLessThanOrEqual(TRAY.halfW - 0.65 + 1e-6)
    expect(Math.abs(local.z)).toBeLessThanOrEqual(TRAY.halfD - 0.65 + 1e-6)
    expect(local.y).toBeGreaterThanOrEqual(0.5)
  })

  it('maps CombatDie-style toss spawns into the corner tray for eight dice', () => {
    // Mirrors CombatDie toss local spawn ranges for ids 0..7.
    // Note: 8 is the per-color cap, not the max mixed pool (7 colors × 8 = 56).
    for (let id = 0; id < 8; id++) {
      const local = {
        x: ((id % 3) - 1) * 0.35,
        y: 1.15,
        z: (Math.floor(id / 3) - 0.4) * 0.45,
      }
      const world = trayLocalToWorld(CORNER, local)
      expect(isOutsideTray(CORNER, world)).toBe(false)
      // Must not land at the old origin-relative world spawn.
      expect(Math.hypot(world.x, world.z)).toBeGreaterThan(5)
    }
  })

  it('recovers origin-relative roll positions back into the transformed tray', () => {
    const bogusWorldSpawns = [
      { x: 0, y: 1.15, z: 0 },
      { x: 0.9, y: 1.4, z: -0.7 },
      { x: -1.2, y: 0.2, z: 1.1 },
    ]
    for (const spawn of bogusWorldSpawns) {
      expect(isOutsideTray(CORNER, spawn)).toBe(true)
      const recovered = clampWorldToTray(CORNER, spawn)
      expect(isOutsideTray(CORNER, recovered)).toBe(false)
      const local = trayWorldToLocal(CORNER, recovered)
      expect(Math.abs(local.x)).toBeLessThan(TRAY.halfW)
      expect(Math.abs(local.z)).toBeLessThan(TRAY.halfD)
    }
  })
})
