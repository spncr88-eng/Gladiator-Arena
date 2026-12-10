/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AttackCommitChrome } from './AttackCommitChrome'

afterEach(cleanup)

describe('attack commit bar', () => {
  it('shows one face per die in the attack pool and commits on Attack', () => {
    const onAttack = vi.fn()
    render(
      <AttackCommitChrome
        dice={[
          { color: 'red', count: 3 },
          { color: 'black', count: 2 },
        ]}
        onAttack={onAttack}
      />,
    )
    expect(screen.getByRole('button', { name: 'Attack' })).toBeTruthy()
    expect(screen.getByText('5 dice · Target confirmed')).toBeTruthy()
    expect(document.querySelectorAll('.attack-commit__die.red')).toHaveLength(3)
    expect(document.querySelectorAll('.attack-commit__die.black')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Attack' }))
    expect(onAttack).toHaveBeenCalledOnce()
  })
})
