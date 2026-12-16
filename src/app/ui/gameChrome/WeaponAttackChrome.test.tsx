// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createInitialState } from '../../../rules'
import { WeaponAttackChrome } from './WeaponAttackChrome'

afterEach(cleanup)
it('shows Staggering Blow with three red dice, adjacent targeting and a plain timing note', () => {
  const { onCommit } = setup(2)
  const button = screen.getByRole('button', { name: 'Staggering Blow' })
  fireEvent.mouseEnter(button)
  const tip = within(screen.getByRole('tooltip'))
  expect(tip.getByText('Two-handed hammer')).toBeTruthy()
  expect(tip.getByText('Can only be used before movement.').querySelector('svg')).toBeNull()
  expect(tip.getAllByRole('img', { name: 'red attack die' })).toHaveLength(3)
  expect(tip.getByRole('img', { name: /Range 1 hex, single target/ })).toBeTruthy()
  fireEvent.click(within(button).getByText('2'))
  expect(onCommit).toHaveBeenCalledExactlyOnceWith('staggering-blow')
})
it('shows Groundbreaker with its own dice, line diagram and integrated 2 Stamina cost', () => {
  const { onCommit } = setup(2)
  const button = screen.getByRole('button', { name: 'Groundbreaker' })
  expect(button.getAttribute('aria-description')).toBe('2 Stamina')
  fireEvent.mouseEnter(button)
  const tip = within(screen.getByRole('tooltip'))
  expect(tip.getByText('Two-handed hammer')).toBeTruthy()
  expect(tip.getAllByRole('img', { name: 'red attack die' })).toHaveLength(2)
  expect(tip.getByRole('img', { name: /Range 3 hexes, line attack/ }).querySelectorAll('path')).toHaveLength(4)
  fireEvent.click(within(button).getByText('2'))
  expect(onCommit).toHaveBeenCalledExactlyOnceWith('groundbreaker')
})
function setup(stamina = 4, offhandWeaponId = 'gladius', weaponId = 'gladius') {
  const state = createInitialState(2), [a, b] = state.gladiators
  state.phase = 'activation'; state.activeGladiatorId = a.id
  Object.assign(a, { weaponId, offhandWeaponId, stamina, position: { q: 0, r: 0 } })
  state.playtest.redDiceCount = 8
  b.position = { q: 1, r: 0 }
  const onCommit = vi.fn(() => true)
  const view = render(<WeaponAttackChrome state={state} attackerId={a.id} defenderId={b.id} onCommit={onCommit}/> )
  return { onCommit, state, ...view }
}
it('replaces the pool with named abilities and commits once without a confirmation', () => {
  const { onCommit } = setup()
  expect(screen.queryByText(/Attack pool/i)).toBeNull()
  const button = screen.getByRole('button', { name: 'Slash' })
  fireEvent.click(within(button).getByText('0')); fireEvent.click(button)
  expect(onCommit).toHaveBeenCalledExactlyOnceWith('sword-slash')
})
it.each([
  ['gladius', 'shield', ['black', 'black', 'black']],
  ['gladius', 'gladius', ['black', 'black', 'black', 'black']],
  ['gladius', 'dagger', ['black', 'black', 'black', 'white', 'white']],
  ['mace', 'gladius', ['black', 'red', 'red', 'black']],
])('previews the standard attack dice for %s with %s, ignoring playtest overrides', (weapon, offhand, colors) => {
  setup(4, offhand, weapon)
  expect(screen.queryByRole('group', { name: /Standard attack dice:/ })).toBeNull()
  for (const name of ['Slash', 'Calculated Strike']) {
    fireEvent.mouseEnter(screen.getByRole('button', { name }))
    const tooltip = screen.getByRole('tooltip')
    expect(within(tooltip).getByText('Perform a standard weapon attack.')).toBeTruthy()
    expect(within(tooltip).getByRole('img', { name: 'Range 1 hex, single target. Blue: self. Red: example target.' })).toBeTruthy()
    const dice = within(tooltip).getByRole('group', { name: /Standard attack dice:/ })
    expect(within(dice).getAllByRole('img').map(die => die.getAttribute('aria-label'))).toEqual(colors.map(color => `${color} attack die`))
    if (name === 'Calculated Strike') {
      expect(within(tooltip).getByText(`Gain ${weapon === 'gladius' && offhand === 'gladius' ? 2 : 1} Focus.`)).toBeTruthy()
    }
  }
})
it.each(['Slash', 'Calculated Strike'])('updates the visible %s dice when equipped weapons change', (name) => {
  const { state, rerender, onCommit } = setup(4, 'shield')
  const [attacker, defender] = state.gladiators
  fireEvent.mouseEnter(screen.getByRole('button', { name }))
  expect(screen.getByRole('group', { name: 'Standard attack dice: 3 black' })).toBeTruthy()
  const next = { ...state, gladiators: state.gladiators.map(g => g.id === attacker.id ? { ...g, offhandWeaponId: 'dagger' } : g) }
  rerender(<WeaponAttackChrome state={next} attackerId={attacker.id} defenderId={defender.id} onCommit={onCommit}/> )
  expect(screen.getByRole('group', { name: 'Standard attack dice: 3 black, 2 white' })).toBeTruthy()
})
it('keeps an unavailable ability inspectable, explains stamina and shows dual-sword Focus', () => {
  const { onCommit } = setup(0)
  const button = screen.getByRole('button', { name: 'Calculated Strike' })
  expect(button.getAttribute('aria-disabled')).toBe('true')
  fireEvent.mouseEnter(button)
  const tooltip = screen.getByRole('tooltip')
  expect(tooltip.parentElement).toBe(button.parentElement)
  expect(tooltip.textContent).toContain('Gain 2 Focus')
  expect(tooltip.textContent).toContain('Requires 1 Stamina; 0 available.')
  fireEvent.click(button)
  expect(onCommit).not.toHaveBeenCalled()
  fireEvent.mouseLeave(button.parentElement!)
  expect(screen.queryByRole('tooltip')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Slash' }))
  expect(onCommit).toHaveBeenCalledExactlyOnceWith('sword-slash')
})
