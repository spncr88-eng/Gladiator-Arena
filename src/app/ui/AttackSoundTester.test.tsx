// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterAll, afterEach, expect, it, vi } from 'vitest'
import { AttackSoundPreview } from '../scene/attackSoundPreview'
import { AttackSoundTester } from './AttackSoundTester'

vi.mock('./AttackSoundScene', () => ({ default: () => <div>Two gladiator preview</div> }))

// jsdom exposes the dialog element but does not implement its modal methods.
const dialogMethods = ['showModal', 'close'] as const
const descriptors = dialogMethods.map(name => Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name))
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: { configurable: true, writable: true, value(this: HTMLDialogElement) { this.open = true } },
  close: { configurable: true, writable: true, value(this: HTMLDialogElement) {
    if (!this.open) return
    this.open = false
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  } },
})
afterAll(() => dialogMethods.forEach((name, index) => {
  const descriptor = descriptors[index]
  if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, name)
}))
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('stays open after StrictMode cleanup queues a close event, and can close and reopen', async () => {
  render(<StrictMode><AttackSoundTester /></StrictMode>)
  fireEvent.click(screen.getByRole('button', { name: 'Test attack sounds' }))
  await act(async () => { await Promise.resolve() })
  expect(screen.getByRole('dialog', { name: 'Attack sound test' })).toBeTruthy()
  expect(await screen.findByText('Two gladiator preview')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Close attack sound test' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Test attack sounds' }))
  await act(async () => { await Promise.resolve() })
  fireEvent(screen.getByRole('dialog', { name: 'Attack sound test' }), new Event('cancel', { cancelable: true }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('opens the tester, selects each sound, plays the animation, and closes cleanly', async () => {
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) { this.open = true })
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) { this.open = false })
  const play = vi.spyOn(AttackSoundPreview.prototype, 'play')
  const stop = vi.spyOn(AttackSoundPreview.prototype, 'stop')
  render(<AttackSoundTester />)
  fireEvent.click(screen.getByRole('button', { name: 'Test attack sounds' }))
  expect(screen.getByRole('dialog', { name: 'Attack sound test' })).toBeTruthy()
  expect(await screen.findByText('Two gladiator preview')).toBeTruthy()
  const selector = screen.getByRole('combobox', { name: 'Attack sound' }) as HTMLSelectElement
  expect(selector.value).toBe('standard')
  expect(selector.options.length).toBe(7)
  for (const clip of ['standard', 'stagger', 'sword', 'blunt', 'axe', 'dagger', 'spear']) {
    fireEvent.change(selector, { target: { value: clip } })
    fireEvent.click(screen.getByRole('button', { name: 'Play attack' }))
    expect(play).toHaveBeenLastCalledWith(clip)
  }
  fireEvent.click(screen.getByRole('button', { name: 'Close attack sound test' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(stop).toHaveBeenCalledOnce()
})
