// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AttackRollChrome } from './AttackRollChrome'

vi.mock('../../scene/attackDiceLoadingSound', () => ({ prepareAttackDiceLoadingSound: vi.fn() }))
afterEach(cleanup)

it('waits for arrival, shows the exact pool beside Roll, and prevents clicks while rolling', () => {
  const roll = vi.fn(), onEnd = vi.fn()
  const { rerender } = render(<AttackRollChrome state={null} onEnd={onEnd}/>)
  expect(screen.queryByRole('button', { name: /^Roll/ })).toBeNull()
  const state = { phase: 'ready' as const, colors: ['black', 'black', 'white', 'red'], roll }
  rerender(<AttackRollChrome state={state} onEnd={onEnd}/>)
  const button = screen.getByRole('button', { name: 'Roll 4 attack dice: 2 black, 1 white, 1 red' })
  expect(screen.getByRole('group', { name: 'Attack dice pool: 2 black, 1 white, 1 red' }).querySelectorAll('.die-face').length).toBe(4)
  expect(button.textContent).toBe('Roll')
  fireEvent.click(button)
  expect(roll).toHaveBeenCalledTimes(1)
  rerender(<AttackRollChrome state={{ ...state, phase: 'rolling' }} onEnd={onEnd}/>)
  fireEvent.click(screen.getByRole('button', { name: /^Rolling/ }))
  fireEvent.click(screen.getByRole('button', { name: 'End attack' }))
  expect(roll).toHaveBeenCalledTimes(1)
  expect(onEnd).not.toHaveBeenCalled()
  rerender(<AttackRollChrome state={{ ...state, phase: 'rolled' }} onEnd={onEnd}/>)
  fireEvent.click(screen.getByRole('button', { name: 'End attack' }))
  expect(onEnd).toHaveBeenCalledTimes(1)
})
