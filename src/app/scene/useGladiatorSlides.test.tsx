/** @vitest-environment jsdom */
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { createCombatPracticeState, moveInCombat, selectCombatGladiator } from './combatPractice'
import { useGladiatorSlides } from './useGladiatorSlides'

afterEach(cleanup)

it('captures the displayed route, starts only after acceptance and does not replay on selection changes', () => {
  const base = createCombatPracticeState(undefined, 2)
  const id = base.gladiators[0].id
  base.gladiators[0].position = { q: 0, r: 0 }
  const state = selectCombatGladiator(base, id)
  const path = [{ q: 0, r: 0 }, { q: 0, r: 1 }, { q: 1, r: 1 }]
  const view = renderHook(({ state }) => useGladiatorSlides(state), { initialProps: { state } })
  act(() => view.result.current.rememberPath(id, path))
  expect(view.result.current.rememberPath(id, path)).toBe(false)
  expect(view.result.current.slides).toEqual({})
  const moved = moveInCombat(state, id, path[2])
  view.rerender({ state: moved })
  const slide = view.result.current.slides[id]
  expect(slide.path).toEqual(path)
  expect(view.result.current.isTraveling(id)).toBe(true)
  expect(view.result.current.rememberPath(id, [path[2], { q: 2, r: 1 }])).toBe(false)
  view.rerender({ state: { ...moved, selectedId: null, activeGladiatorId: null } })
  expect(view.result.current.slides[id]).toBe(slide)
  act(() => { slide.playback!.done = true; slide.onComplete?.() })
  expect(view.result.current.isTraveling(id)).toBe(false)
  expect(view.result.current.traveling).toBe(false)
  view.rerender({ state: base })
  expect(view.result.current.slides).toEqual({})
  expect(view.result.current.isTraveling(id)).toBe(false)
})

it('releases the click guard when rules reject an intent without changing state', async () => {
  const state = createCombatPracticeState(undefined, 2)
  const view = renderHook(() => useGladiatorSlides(state))
  const id = state.gladiators[0].id
  act(() => { view.result.current.rememberPath(id, [{ q: 0, r: 0 }, { q: 1, r: 0 }]) })
  expect(view.result.current.isTraveling(id)).toBe(true)
  await act(async () => { await Promise.resolve() })
  expect(view.result.current.isTraveling(id)).toBe(false)
})
