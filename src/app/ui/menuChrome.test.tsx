/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { HideMenuButton, MenuChromeProvider, ShowMenuButton } from './menuChrome'
import { useMenuChrome } from './menuChromeContext'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

function Frame() {
  const { collapsed } = useMenuChrome()
  const hiddenClass = collapsed ? 'menu-chrome-collapsed' : undefined
  return (
    <>
      <ShowMenuButton />
      <div id="match-menu-online" hidden={collapsed} className={hiddenClass}>
        Online
      </div>
      <header id="match-menu" hidden={collapsed} className={hiddenClass}>
        <span>Match menu</span>
        <HideMenuButton />
      </header>
    </>
  )
}

function Harness() {
  return (
    <MenuChromeProvider>
      <Frame />
    </MenuChromeProvider>
  )
}

describe('menu chrome', () => {
  it('hides the online strip and the page menu, then brings them back', () => {
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Hide menu' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show menu' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Hide menu' }))

    expect(screen.getByRole('banner', { hidden: true }).hasAttribute('hidden')).toBe(true)
    expect(document.getElementById('match-menu-online')?.hasAttribute('hidden')).toBe(true)
    expect(screen.getByRole('button', { name: 'Show menu' })).toBeTruthy()
    expect(sessionStorage.getItem('gladiator-arena-menu-collapsed')).toBe('1')

    fireEvent.click(screen.getByRole('button', { name: 'Show menu' }))

    expect(screen.getByRole('banner').hasAttribute('hidden')).toBe(false)
    expect(document.getElementById('match-menu-online')?.hasAttribute('hidden')).toBe(false)
    expect(screen.getByRole('button', { name: 'Hide menu' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show menu' })).toBeNull()
    expect(sessionStorage.getItem('gladiator-arena-menu-collapsed')).toBe('0')
  })

  it('stays collapsed after a reload in the same tab', () => {
    sessionStorage.setItem('gladiator-arena-menu-collapsed', '1')
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Show menu' })).toBeTruthy()
    expect(screen.getByRole('banner', { hidden: true }).hasAttribute('hidden')).toBe(true)
  })
})
