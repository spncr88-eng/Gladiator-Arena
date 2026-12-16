/** @vitest-environment jsdom */
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { movePath } from '../../rules'
import { createCombatPracticeState, moveInCombat, selectCombatGladiator } from './combatPractice'
import { useMovementPreview } from './useMovementPreview'
import { useGladiatorSlides } from './useGladiatorSlides'

afterEach(cleanup)
const origin = { q: 0, r: 0 }, first = { q: 1, r: 0 }, second = { q: 0, r: 1 }, third = { q: -1, r: 1 }
function setup() {
  const base = createCombatPracticeState(undefined, 2)
  const id = base.gladiators[0].id
  base.gladiators[0].position = origin
  const state = selectCombatGladiator(base, id)
  const view = renderHook(({ state, moverId }) => ({
    ...useMovementPreview(state, moverId), ...useGladiatorSlides(state),
  }), { initialProps: { state, moverId: id as string | null } })
  return { view, state, id }
}
const control = (down: boolean) => act(() => {
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: 'Control', ctrlKey: down }))
})

it('holds the exact hover order and immediately reverts to normal on Ctrl release', () => {
  const { view, state, id } = setup()
  control(true)
  for (const hex of [first, second, third]) act(() => view.result.current.hoverHex(hex))
  expect(view.result.current.moveTrail).toEqual([origin, first, second, third])
  expect(view.result.current.pathForClick(id, third)).toEqual([origin, first, second, third])
  expect(view.result.current.pathForClick(id, { q: -2, r: 1 })).toBeNull()
  control(false)
  expect(view.result.current.isTracing()).toBe(false)
  expect(view.result.current.moveTrail).toEqual(movePath(state, id, third))
})

it('commits and animates the detour without shortening it, even if Ctrl is released afterward', () => {
  const { view, state, id } = setup()
  control(true)
  for (const hex of [first, second, third]) act(() => view.result.current.hoverHex(hex))
  const chosen = view.result.current.pathForClick(id, third)!
  act(() => { view.result.current.rememberPath(id, chosen) })
  view.rerender({ state: moveInCombat(state, id, third), moverId: null })
  control(false)
  expect(view.result.current.slides[id].path).toEqual([origin, first, second, third])
  expect(view.result.current.moveTrail).toEqual([])
})

it('preserves a two-step preview on Ctrl press and extends it without taking a shortcut', () => {
  const { view, state, id } = setup()
  act(() => view.result.current.hoverHex({ q: 0, r: 2 }))
  const preview = view.result.current.moveTrail
  expect(preview).toHaveLength(3)
  control(true)
  expect(view.result.current.moveTrail).toEqual(preview)
  const next = { q: 1, r: 1 }
  act(() => view.result.current.hoverHex(next))
  expect(view.result.current.moveTrail).toEqual([...preview, next])
  expect(view.result.current.pathForClick(id, next)).toEqual([...preview, next])
  expect(movePath(state, id, next)).toHaveLength(3)
  act(() => view.result.current.hoverHex({ q: 2, r: 1 }))
  expect(view.result.current.moveTrail).toEqual([...preview, next])
  control(false)
  expect(view.result.current.moveTrail).toEqual(movePath(state, id, { q: 2, r: 1 }))
})

it('retains a full three-step preview on Ctrl press and clears on blur', () => {
  const { view } = setup()
  act(() => view.result.current.hoverHex({ q: 0, r: 3 }))
  expect(view.result.current.moveTrail).toHaveLength(4)
  const preview = view.result.current.moveTrail
  control(true)
  expect(view.result.current.moveTrail).toEqual(preview)
  act(() => view.result.current.hoverHex({ q: 1, r: 3 }))
  expect(view.result.current.moveTrail).toEqual(preview)
  act(() => window.dispatchEvent(new Event('blur')))
  expect(view.result.current.isTracing()).toBe(false)
  expect(view.result.current.moveTrail).toEqual([])
  act(() => view.result.current.hoverHex(second))
  expect(view.result.current.moveTrail).toEqual([origin, second])
})

it('does not capture Control while typing and resets traces when the mover changes', () => {
  const { view, state, id } = setup()
  const input = document.createElement('input')
  document.body.append(input)
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Control', ctrlKey: true, bubbles: true })))
  expect(view.result.current.isTracing()).toBe(false)
  input.remove()
  control(true)
  act(() => view.result.current.hoverHex(first))
  view.rerender({ state, moverId: null })
  expect(view.result.current.moveTrail).toEqual([])
  expect(view.result.current.pathForClick(id, first)).toBeNull()
})
