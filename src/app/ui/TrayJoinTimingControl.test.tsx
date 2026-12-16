// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TrayTestButton } from './TrayTestButton'
import { TrayJoinTimingControl } from './TrayJoinTimingControl'
import { DEFAULT_TRAY_JOIN_OFFSET, getTrayJoinOffset, loadTrayJoinOffset, setTrayJoinOffset } from '../scene/trayJoinSettings'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  localStorage.clear()
  setTrayJoinOffset(DEFAULT_TRAY_JOIN_OFFSET)
})

it('keeps the tray test available without sound timing controls', () => {
  const testTrays = vi.fn()
  render(<TrayTestButton phase="home" disabled={false} onClick={testTrays}/>)
  expect(screen.queryByRole('slider', { name: 'Join sound timing' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Test trays: Bring in' }))
  expect(testTrays).toHaveBeenCalledOnce()
})

it('previews immediately and saves explicitly', () => {
  render(<TrayJoinTimingControl/>)
  const slider = screen.getByRole('slider', { name: 'Join sound timing' })
  expect((slider as HTMLInputElement).value).toBe('-0.6')
  fireEvent.change(slider, { target: { value: '0.12' } })
  expect(getTrayJoinOffset()).toBe(0.12)
  expect(slider.getAttribute('aria-valuetext')).toBe('0.12 s after the lock')
  expect(loadTrayJoinOffset()).toBe(DEFAULT_TRAY_JOIN_OFFSET)
  fireEvent.click(screen.getByRole('button', { name: 'Save timing' }))
  expect(loadTrayJoinOffset()).toBe(0.12)
  expect(screen.getByRole('status').textContent).toBe('Saved on this browser.')
  // A later unsaved experiment must not overwrite the saved preference.
  fireEvent.change(slider, { target: { value: '-0.2' } })
  expect(getTrayJoinOffset()).toBe(-0.2)
  expect(loadTrayJoinOffset()).toBe(0.12)
})

it('loads the saved value when the settings module starts again', async () => {
  render(<TrayJoinTimingControl/>)
  fireEvent.change(screen.getByRole('slider'), { target: { value: '-0.31' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save timing' }))
  vi.resetModules()
  const restarted = await import('../scene/trayJoinSettings')
  expect(restarted.getTrayJoinOffset()).toBe(-0.31)
})

it('reports a storage failure without stopping the preview', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable') })
  render(<TrayJoinTimingControl/>)
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0.08' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save timing' }))
  expect(getTrayJoinOffset()).toBe(0.08)
  expect(screen.getByRole('status').textContent).toContain('Could not save')
})
