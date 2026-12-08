/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  CollapseSideColButton,
  SideColChromeProvider,
  ShowSideColButton,
} from './sideColChrome'
import { useSideColChrome } from './sideColChromeContext'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

function Frame({ showRestore }: { showRestore: boolean }) {
  const { collapsed } = useSideColChrome()
  return (
    <>
      <ShowSideColButton visible={showRestore} />
      <div id="side-col" hidden={collapsed}>
        <span>Right column</span>
        <CollapseSideColButton />
      </div>
    </>
  )
}

function Harness({ showRestore = true }: { showRestore?: boolean }) {
  return (
    <SideColChromeProvider>
      <Frame showRestore={showRestore} />
    </SideColChromeProvider>
  )
}

describe('side column chrome', () => {
  it('collapses the whole right column, then brings it back', () => {
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Collapse panel' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show panel' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel' }))

    expect(document.getElementById('side-col')?.hasAttribute('hidden')).toBe(true)
    expect(screen.getByRole('button', { name: 'Show panel' })).toBeTruthy()
    expect(sessionStorage.getItem('gladiator-arena-side-col-collapsed')).toBe('1')

    fireEvent.click(screen.getByRole('button', { name: 'Show panel' }))

    expect(document.getElementById('side-col')?.hasAttribute('hidden')).toBe(false)
    expect(screen.getByRole('button', { name: 'Collapse panel' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show panel' })).toBeNull()
    expect(sessionStorage.getItem('gladiator-arena-side-col-collapsed')).toBe('0')
  })

  it('stays collapsed after a reload in the same tab', () => {
    sessionStorage.setItem('gladiator-arena-side-col-collapsed', '1')
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Show panel' })).toBeTruthy()
    expect(document.getElementById('side-col')?.hasAttribute('hidden')).toBe(true)
  })

  it('honors the older fighter-panel collapse preference', () => {
    sessionStorage.setItem('gladiator-arena-selection-panel-collapsed', '1')
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Show panel' })).toBeTruthy()
    expect(document.getElementById('side-col')?.hasAttribute('hidden')).toBe(true)
  })

  it('hides the restore tab when the column has nothing to show', () => {
    sessionStorage.setItem('gladiator-arena-side-col-collapsed', '1')
    render(<Harness showRestore={false} />)

    expect(screen.queryByRole('button', { name: 'Show panel' })).toBeNull()
  })
})
