vi.mock('./D8SizeComparison', () => ({ NumberedReferenceD8: () => null }))
/** @vitest-environment jsdom */
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CharacterMats } from './CharacterMats'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'

const renderBoard = vi.hoisted(() => vi.fn())
vi.mock('./blackPlayerBoard/BlackPlayerBoard', () => ({ BlackPlayerBoard: (props: unknown) => { renderBoard(props); return null } }))
vi.mock('./ResourceCubes', () => ({ ResourceCubes: () => null }))
afterEach(() => { cleanup(); renderBoard.mockClear() })

// Mount the real memo boundary, replacing only expensive WebGL children.
// SVG accepts the Three group tags without creating a WebGL context in jsdom.
describe('player board render isolation', () => {
  it('skips unrelated parent updates but still updates changed miniature configurations', () => {
    const miniatures: ArenaMiniatures = { A: 'felix', B: 'cassius', C: 'livia', D: 'brutus', E: 'talon', F: 'titus', G: 'decimus', H: 'varro', I: 'felix' }
    const onCards = vi.fn(), onInspect = vi.fn()
    const container = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    document.body.appendChild(container)
    const view = render(<CharacterMats miniatures={miniatures} onCards={onCards} onInspect={onInspect}/>, { container })
    expect(renderBoard).toHaveBeenCalledTimes(4)
    renderBoard.mockClear()
    for (let i = 0; i < 5; i++) view.rerender(<CharacterMats miniatures={miniatures} onCards={onCards} onInspect={onInspect}/>)
    expect(renderBoard).not.toHaveBeenCalled()
    view.rerender(<CharacterMats miniatures={{ ...miniatures, A: 'livia' }} onCards={onCards} onInspect={onInspect}/>)
    expect(renderBoard).toHaveBeenCalledTimes(4)
    expect(renderBoard.mock.calls[0][0].settings.gladiator).toBe('livia')
    expect(renderBoard.mock.calls[0][0].onInspect).toBe(onInspect)
  })
})
