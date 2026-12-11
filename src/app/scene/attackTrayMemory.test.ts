import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearAttackTrayPlace,
  flipTrayPlace,
  mirroredYaw,
  openingTrayPlace,
  readAttackTrayPlace,
  rememberAttackTrayPlace,
  trayPlaceForSeat,
  trayPlaceToRemember,
} from './attackTrayMemory'

describe('attack tray memory', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens the first attack at the default spot and the locked facing', () => {
    expect(openingTrayPlace(null, { x: 1.5, z: -2 }, -1.5708)).toEqual({
      x: 1.5,
      z: -2,
      yaw: -1.5708,
      index: 0,
    })
  })

  it('returns later attacks to the place the player left', () => {
    const saved = { x: 4, z: -3.25, yaw: -2.4, index: 3 }
    expect(openingTrayPlace(saved, { x: 1, z: 2 }, -1.57)).toBe(saved)
  })

  it('keeps a place for the rest of the match and drops it for a new one', () => {
    const bag = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => bag.get(key) ?? null,
      setItem: (key: string, value: string) => { bag.set(key, value) },
      removeItem: (key: string) => { bag.delete(key) },
    })
    expect(readAttackTrayPlace()).toBeNull()
    rememberAttackTrayPlace({ x: 2, z: 3, yaw: -0.5, index: 1 })
    expect(readAttackTrayPlace()).toEqual({ x: 2, z: 3, yaw: -0.5, index: 1 })
    clearAttackTrayPlace()
    expect(readAttackTrayPlace()).toBeNull()
  })

  it('puts blue on the opposite side of the spot red saved', () => {
    const saved = { x: 1.25, z: -2.5, yaw: 0.4, index: 2 }
    const blue = trayPlaceForSeat('B', saved, { x: 9, z: 9 }, 0)
    expect(blue.x).toBeCloseTo(-saved.x)
    expect(blue.z).toBeCloseTo(-saved.z)
    expect(blue.yaw).toBeCloseTo(mirroredYaw(saved.yaw))
    expect(blue.index).toBe(saved.index)
    expect(trayPlaceForSeat('A', saved, { x: 0, z: 0 }, 1)).toEqual(saved)

    const remembered = trayPlaceToRemember('B', blue)
    expect(remembered.x).toBeCloseTo(saved.x)
    expect(remembered.z).toBeCloseTo(saved.z)
    expect(remembered.yaw).toBeCloseTo(saved.yaw)
    expect(flipTrayPlace(flipTrayPlace(saved)).x).toBeCloseTo(saved.x)
    expect(flipTrayPlace(flipTrayPlace(saved)).yaw).toBeCloseTo(saved.yaw)
  })

  it('faces blue the other way when no spot has been saved yet', () => {
    const placed = trayPlaceForSeat('B', null, { x: 3, z: -1 }, 0.5)
    expect(placed).toEqual({ x: 3, z: -1, yaw: mirroredYaw(0.5), index: 0 })
  })
})
