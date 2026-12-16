/** @vitest-environment jsdom */
import { renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useDeploymentPlacementSound } from './deploymentPlacementSound'

vi.mock('../dice/diceSound', () => ({ playMiniatureSetDownSound: vi.fn() }))

it('plays the set-down sound once after a deployment placement', async () => {
  const { playMiniatureSetDownSound } = await import('../dice/diceSound')
  const { result, rerender } = renderHook(() => useDeploymentPlacementSound())
  result.current()
  rerender()
  expect(playMiniatureSetDownSound).toHaveBeenCalledTimes(1)
  rerender()
  expect(playMiniatureSetDownSound).toHaveBeenCalledTimes(1)
})
