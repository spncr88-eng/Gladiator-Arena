/** @vitest-environment jsdom */
import { renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useActivationMoveSound } from './activationMoveSound'

vi.mock('../dice/diceSound', () => ({ playMiniatureSetDownSound: vi.fn() }))

it('plays the set-down sound once after a landed activation step', async () => {
  const { playMiniatureSetDownSound } = await import('../dice/diceSound')
  const { result, rerender } = renderHook(() => useActivationMoveSound())
  result.current()
  rerender()
  expect(playMiniatureSetDownSound).toHaveBeenCalledTimes(1)
  rerender()
  expect(playMiniatureSetDownSound).toHaveBeenCalledTimes(1)
})
