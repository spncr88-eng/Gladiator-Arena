import { afterEach, expect, it } from 'vitest'
import { getTableFinishId, setTableFinish } from './tableFinishChoice'
import { TABLE_FINISHES } from './tableFinishes'

afterEach(() => {
  setTableFinish('espresso')
})

it('offers the espresso table and four photographed alternatives', () => {
  expect(TABLE_FINISHES.map((finish) => finish.id)).toEqual([
    'espresso',
    'walnut',
    'leather',
    'velvet',
    'slate',
  ])
  expect(new Set(TABLE_FINISHES.map((finish) => finish.label)).size).toBe(5)
  for (const finish of TABLE_FINISHES) {
    expect(finish.maps).toHaveLength(3)
    expect(finish.period).toBeGreaterThan(0.2)
    expect(finish.normalScale).toBeLessThan(0.4)
  }
})

it('keeps espresso until another finish is chosen', () => {
  expect(getTableFinishId()).toBe('espresso')
  setTableFinish('velvet')
  expect(getTableFinishId()).toBe('velvet')
  setTableFinish('velvet')
  expect(getTableFinishId()).toBe('velvet')
  setTableFinish('slate')
  expect(getTableFinishId()).toBe('slate')
})
