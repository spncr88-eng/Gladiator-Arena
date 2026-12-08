/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  CollapseSelectionPanelButton,
  SelectionPanelChromeProvider,
  ShowSelectionPanelButton,
} from './selectionPanelChrome'
import { useSelectionPanelChrome } from './selectionPanelChromeContext'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

function Frame({ showRestore }: { showRestore: boolean }) {
  const { collapsed } = useSelectionPanelChrome()
  return (
    <>
      <ShowSelectionPanelButton visible={showRestore} />
      <div id="fighter-controls" hidden={collapsed}>
        <span>Fighter stats</span>
        <CollapseSelectionPanelButton />
      </div>
    </>
  )
}

function Harness({ showRestore = true }: { showRestore?: boolean }) {
  return (
    <SelectionPanelChromeProvider>
      <Frame showRestore={showRestore} />
    </SelectionPanelChromeProvider>
  )
}

describe('selection panel chrome', () => {
  it('collapses the fighter panel, then brings it back', () => {
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Collapse panel' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show panel' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel' }))

    expect(document.getElementById('fighter-controls')?.hasAttribute('hidden')).toBe(true)
    expect(screen.getByRole('button', { name: 'Show panel' })).toBeTruthy()
    expect(sessionStorage.getItem('gladiator-arena-selection-panel-collapsed')).toBe('1')

    fireEvent.click(screen.getByRole('button', { name: 'Show panel' }))

    expect(document.getElementById('fighter-controls')?.hasAttribute('hidden')).toBe(false)
    expect(screen.getByRole('button', { name: 'Collapse panel' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show panel' })).toBeNull()
    expect(sessionStorage.getItem('gladiator-arena-selection-panel-collapsed')).toBe('0')
  })

  it('stays collapsed after a reload in the same tab', () => {
    sessionStorage.setItem('gladiator-arena-selection-panel-collapsed', '1')
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Show panel' })).toBeTruthy()
    expect(document.getElementById('fighter-controls')?.hasAttribute('hidden')).toBe(true)
  })

  it('hides the restore tab when nothing is selected', () => {
    sessionStorage.setItem('gladiator-arena-selection-panel-collapsed', '1')
    render(<Harness showRestore={false} />)

    expect(screen.queryByRole('button', { name: 'Show panel' })).toBeNull()
  })
})
