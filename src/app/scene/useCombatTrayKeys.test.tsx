// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, renderHook } from '@testing-library/react'
import type { CombatExchange } from '../../rules/combatExchange'
import { useCombatTrayKeys } from './useCombatTrayKeys'

afterEach(cleanup)
const exchange: CombatExchange = { stage: 'attack', startedAt: 0, busyUntil: 0,
  attackDice: [], armorDice: [], armorRolled: false, dodgeUsed: false, selection: null,
  pose: { x: 0, z: 0, yaw: 0 }, events: [] }

it('uses X for the whole joined pair during either combat phase, ignoring typing and repeats', () => {
  const send = vi.fn()
  const { rerender } = renderHook(({ value, control }) => useCombatTrayKeys(value, 42, control, send),
    { initialProps: { value: exchange, control: true } })
  fireEvent.keyDown(window, { key: 'x' })
  expect(send).toHaveBeenLastCalledWith({ type: 'toggle-tray-lift', attackId: 42 })
  send.mockClear()
  fireEvent.keyDown(window, { key: 'x', repeat: true })
  fireEvent.keyDown(window, { key: 'x', ctrlKey: true })
  const input = document.createElement('input')
  document.body.append(input)
  fireEvent.keyDown(input, { key: 'x' })
  input.remove()
  expect(send).not.toHaveBeenCalled()
  rerender({ value: { ...exchange, stage: 'defense' }, control: true })
  fireEvent.keyDown(window, { key: 'X' })
  expect(send).toHaveBeenCalledOnce()
  send.mockClear()
  rerender({ value: exchange, control: false })
  fireEvent.keyDown(window, { key: 'x' })
  rerender({ value: { ...exchange, stage: 'returning' }, control: true })
  fireEvent.keyDown(window, { key: 'x' })
  rerender({ value: { ...exchange, busyUntil: Date.now() + 1000 }, control: true })
  fireEvent.keyDown(window, { key: 'x' })
  expect(send).not.toHaveBeenCalled()
})
