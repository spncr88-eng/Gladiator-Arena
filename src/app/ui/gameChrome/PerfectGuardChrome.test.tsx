// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createInitialState } from '../../../rules'
import { declarePerfectGuard } from '../../../rules/perfectGuard'
import { PerfectGuardChrome } from './PerfectGuardChrome'

afterEach(cleanup)
it('shows timing and self range with a 5 Focus cost and updates to ready after declaration', () => {
  const state = createInitialState(2)
  state.phase = 'activation'; state.gladiators[0].focus = 5
  const id = state.gladiators[0].id, onDeclare = vi.fn(() => true)
  const view = render(<PerfectGuardChrome state={state} gladiatorId={id} actor={null} onDeclare={onDeclare}/> )
  const button = screen.getByRole('button', { name: 'Perfect Guard' })
  expect(within(button).getByText('5')).toBeTruthy()
  fireEvent.mouseEnter(button)
  const tip = screen.getByRole('tooltip')
  expect(within(tip).getByText('Declare before the incoming attack is revealed.')).toBeTruthy()
  expect(within(tip).getByRole('img', { name: 'Range self, you only. Blue: self.' })).toBeTruthy()
  expect(within(tip).queryByText('Attack dice')).toBeNull()
  fireEvent.click(button)
  expect(onDeclare).toHaveBeenCalledExactlyOnceWith(id)
  const result = declarePerfectGuard(state, id)
  if (!result.ok) throw Error(result.error)
  view.rerender(<PerfectGuardChrome state={result.state} gladiatorId={id} actor={null} onDeclare={onDeclare}/> )
  expect(screen.getByRole('status').textContent).toBe('Guard ready')
  fireEvent.click(button)
  expect(onDeclare).toHaveBeenCalledTimes(1)
})
it('hides an unaffordable guard and another player’s ability', () => {
  const state = createInitialState(2)
  state.phase = 'activation'; state.gladiators[0].focus = 4
  const id = state.gladiators[0].id, onDeclare = vi.fn(() => true)
  const view = render(<PerfectGuardChrome state={state} gladiatorId={id} actor={null} onDeclare={onDeclare}/> )
  expect(screen.queryByRole('button', { name: 'Perfect Guard' })).toBeNull()
  expect(onDeclare).not.toHaveBeenCalled()
  view.rerender(<PerfectGuardChrome state={state} gladiatorId={id} actor={state.gladiators[1].team} onDeclare={onDeclare}/> )
  expect(screen.queryByRole('button')).toBeNull()
})
