/** @vitest-environment jsdom */
import { render, waitFor, cleanup } from '@testing-library/react'
import { expect, it, vi, afterEach } from 'vitest'
import { Texture } from 'three'
import { HeroBoardCards } from './HeroBoard'
import { defaults } from './layout'
import { createHeroLayout } from './heroLayout'

vi.mock('../TabletopPieces', () => ({ TabletopPiece: () => null, useEquipmentCards: () => [] }))
vi.mock('./heroAssets', () => ({
  HERO_ASSET: '/', engravingTexture: vi.fn(), ensureCardDataUrl: () => 'test.png',
  createComponentAssets: (_sheets: unknown, options: { onlyIds: Set<string> }) => Object.fromEntries([...options.onlyIds].map(id => [id, { map: {}, title: id, url: id, aspect: 1, sample: false }])),
}))
vi.mock('./cardBacks', () => ({ CARD_BACK_URL: '/back.png', attachCardBacks: (cards: unknown) => cards }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('does not republish card previews when the parent copies settings or updates resources', async () => {
  vi.stubGlobal('Image', class { decoding = ''; onload?: () => void; set src(_value: string) { queueMicrotask(() => this.onload?.()) } })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => setTimeout(() => callback(0), 0))
  const back = new Texture({} as HTMLImageElement), onCards = vi.fn(), onInspect = vi.fn()
  const settings = defaults('hero'), layout = createHeroLayout(settings)
  const container = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const props = { back, onCards, onInspect, layout }
  const view = render(<HeroBoardCards {...props} settings={settings}/>, { container })
  await waitFor(() => expect(onCards).toHaveBeenCalledTimes(2), { timeout: 4000 })
  onCards.mockClear()
  for (let i = 0; i < 4; i++) view.rerender(<HeroBoardCards {...props} settings={{ ...settings, staminaSpent: i }}/>)
  await new Promise(resolve => setTimeout(resolve, 50))
  expect(onCards).not.toHaveBeenCalled()
  view.rerender(<HeroBoardCards {...props} settings={{ ...settings, weapon: 'axe' }}/>)
  await waitFor(() => expect(onCards).toHaveBeenCalledTimes(2))
})
