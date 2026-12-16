/** @vitest-environment jsdom */
import { render, waitFor, cleanup } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DigitalVitals } from './DigitalVitals'
import type { Resources } from './resource'

const mocks = vi.hoisted(() => ({ draw: vi.fn(), invalidate: vi.fn(), dispose: vi.fn() }))
vi.mock('@react-three/fiber', () => ({ useThree: (select: (state: unknown) => unknown) => select({ invalidate: mocks.invalidate, gl: { capabilities: { getMaxAnisotropy: () => 8 } } }) }))
vi.mock('./artwork', () => ({
  createDisplay: () => ({ surface: { getContext: () => ({ fillStyle: '', fillRect() {} }) }, texture: { dispose: mocks.dispose } }),
  loadArtwork: async () => ({ base: {}, blueBase: {} }),
}))
vi.mock('./portrait', () => ({ PORTRAIT: { width: 1120, height: 1514 }, portraitBase: () => ({}), drawPortrait: mocks.draw }))
afterEach(() => { cleanup(); vi.clearAllMocks() })

it('uploads the display only when a displayed value changes, not on copied match state', async () => {
  const values = (): Resources => ({ health: { current: 6, max: 6 }, stamina: { current: 4, max: 4 }, focus: { current: 0, max: 10 } })
  const screen = { position: [0, 0, 0] as [number, number, number], width: 2, depth: 3 }
  const container = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const view = render(<DigitalVitals screen={screen} resources={values()}/>, { container })
  await waitFor(() => expect(mocks.draw).toHaveBeenCalledTimes(1))
  for (let i = 0; i < 5; i++) view.rerender(<DigitalVitals screen={{ ...screen }} resources={values()}/>)
  expect(mocks.draw).toHaveBeenCalledTimes(1)
  view.rerender(<DigitalVitals screen={screen} resources={{ ...values(), health: { current: 3, max: 6 } }}/>)
  expect(mocks.draw).toHaveBeenCalledTimes(2)
  expect(mocks.draw.mock.calls[1][3].health.current).toBe(3)
})
