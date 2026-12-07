import { describe, expect, it } from 'vitest'
import { GameActionPanel } from './GameActionPanel'
import {
  CHROME_CATALOG,
  ChromeId,
  approvedChrome,
  placeholderChrome,
  resolveChrome,
} from './registry'

describe('chrome registry', () => {
  it('keeps stable chrome IDs', () => {
    expect(ChromeId.GameActionPanel).toBe('game-action-panel')
    expect(ChromeId.DeployConfirm).toBe('deploy-confirm')
  })

  it('resolves game-action-panel for approved and placeholder mounts', () => {
    expect(resolveChrome(ChromeId.GameActionPanel, 'approved')).toBe(GameActionPanel)
    expect(resolveChrome(ChromeId.GameActionPanel, 'placeholder')).toBe(GameActionPanel)
    expect(approvedChrome[ChromeId.GameActionPanel]).toBe(GameActionPanel)
    expect(placeholderChrome[ChromeId.GameActionPanel]).toBe(GameActionPanel)
  })

  it('documents deploy-confirm as a gameplay adapter over game-action-panel', () => {
    const deploy = CHROME_CATALOG.find((e) => e.id === ChromeId.DeployConfirm)
    const panel = CHROME_CATALOG.find((e) => e.id === ChromeId.GameActionPanel)
    expect(panel?.kind).toBe('presentation')
    expect(deploy?.kind).toBe('gameplay-adapter')
    expect(deploy?.notes).toMatch(/game-action-panel/)
  })
})
