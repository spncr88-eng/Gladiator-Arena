/** @vitest-environment jsdom */
import { useState } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { TabletopControls } from './TabletopControls'

let frame: (_: unknown, delta: number) => void
vi.mock('@react-three/fiber', () => ({
  useThree: () => view,
  useFrame: (callback: typeof frame) => { frame = callback },
}))
const camera = new THREE.PerspectiveCamera()
const controls = {
  enabled: true,
  target: new THREE.Vector3(3, 0, 4),
  update: vi.fn(),
  saveState: vi.fn(),
  reset: vi.fn(),
}
const view = { camera, controls, gl: { domElement: document.createElement('canvas') } }

afterEach(() => { cleanup(); vi.clearAllMocks(); controls.enabled = true })

function Selection() {
  const [selected, setSelected] = useState(true)
  return <>
    <TabletopControls onCancel={() => setSelected(false)}/>
    <output>{selected ? 'Gladiator selected' : 'No selection'}</output>
  </>
}

it('deselects on Escape without moving the camera or broadcasting pointer cancellation', () => {
  camera.position.set(8, 12, 15)
  const position = camera.position.clone()
  const rotation = camera.quaternion.clone()
  const target = controls.target.clone()
  const cancelled = vi.fn()
  window.addEventListener('pointercancel', cancelled)
  try {
    render(<Selection/>)
    fireEvent.keyDown(window, { key: 'w', code: 'KeyW' })
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' })
    frame(null, 0.05)
    expect(screen.getByText('No selection')).toBeTruthy()
    expect(camera.position.equals(position)).toBe(true)
    expect(camera.quaternion.equals(rotation)).toBe(true)
    expect(controls.target.equals(target)).toBe(true)
    expect(controls.reset).not.toHaveBeenCalled()
    expect(cancelled).not.toHaveBeenCalled()
  } finally {
    window.removeEventListener('pointercancel', cancelled)
  }
})

it('still deselects while camera controls are disabled for a piece drag', () => {
  controls.enabled = false
  render(<Selection/>)
  fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' })
  expect(screen.getByText('No selection')).toBeTruthy()
  expect(controls.reset).not.toHaveBeenCalled()
})

it('keeps Space as the explicit reset-view shortcut', () => {
  render(<Selection/>)
  fireEvent.keyDown(window, { key: ' ', code: 'Space' })
  expect(controls.reset).toHaveBeenCalledOnce()
  expect(screen.getByText('Gladiator selected')).toBeTruthy()
})
