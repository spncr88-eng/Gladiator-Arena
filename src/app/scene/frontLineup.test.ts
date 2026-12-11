import { expect, it } from 'vitest'
import { hexDistance } from '../../rules'
import { GLADIATOR_MODELS } from './gladiatorModels'
import { hexToWorld } from './hexMath'
import { frontLineSlots, hexInsideArena } from './frontLineup'
import { modelFrontYaw, parseModelFrontYaw, replaceModelFrontSource } from './modelFrontYaw'
import source from './modelFrontYaw.ts?raw'

it('stands every sculpt on its own arena hex with a forward hex to the south', () => {
  const slots = frontLineSlots()
  expect(slots.map((slot) => slot.id)).toEqual(Object.keys(GLADIATOR_MODELS))
  const occupied = new Set(slots.map((slot) => `${slot.hex.q},${slot.hex.r}`))
  expect(occupied.size).toBe(slots.length)
  for (const slot of slots) {
    expect(hexInsideArena(slot.hex)).toBe(true)
    expect(hexInsideArena(slot.forward)).toBe(true)
    expect(hexDistance(slot.hex, slot.forward)).toBe(1)
    const [, , fromZ] = hexToWorld(slot.hex, 1)
    const [, , toZ] = hexToWorld(slot.forward, 1)
    expect(toZ).toBeGreaterThan(fromZ)
  }
})

it('reads a complete front table and ignores a partial one', () => {
  const zeros = Object.fromEntries(Object.keys(GLADIATOR_MODELS).map((id) => [id, 0]))
  expect(parseModelFrontYaw(zeros)).toEqual(zeros)
  expect(parseModelFrontYaw({ varro: 1 })).toBeNull()
  expect(modelFrontYaw(undefined)).toBe(0)
})

it('rewrites only the front table', () => {
  const yaw = Object.fromEntries(Object.keys(GLADIATOR_MODELS).map((id) => [id, id === 'livia' ? Math.PI / 2 : 0]))
  const next = replaceModelFrontSource(source, yaw as Record<keyof typeof GLADIATOR_MODELS, number>)
  expect(next).toContain('livia: 1.5708, // 90°')
  expect(next).toContain('export function modelFrontYaw')
  expect(next).not.toContain('livia: 0, // 0°')
})
