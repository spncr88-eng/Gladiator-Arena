// @vitest-environment jsdom
import { beforeAll, afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ComponentLibrary } from './ComponentLibrary'
import { CATALOG } from './componentCatalog'

vi.mock('./ComponentPieces', () => ({ PiecePreview: ({ spec }: { spec: { title: string } }) => <div data-testid="previous-preview">{spec.title} preview</div> }))
vi.mock('./GladiatorPreview', () => ({ GladiatorPreview: () => <div>Miniature</div> }))
vi.mock('./WoodDefenseReview', () => ({
  WoodDefenseApprovedPreview: () => <div data-testid="approved-model-preview">Approved 3D preview</div>,
  WoodDefenseComparison: () => <div data-testid="wood-comparison">Approved and previous 3D previews</div>,
}))

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  Element.prototype.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(cleanup)

describe('library-only wooden die approval', () => {
  it('preserves existing library and Dice defaults, then exposes the approved collection model without game placement', () => {
    const onPlace = vi.fn()
    render(<ComponentLibrary open onClose={vi.fn()} cards={[]} onPlace={onPlace}/>)
    expect(screen.getByRole('heading', { name: 'Varro' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Dice/ }))
    expect(screen.getByRole('heading', { name: CATALOG.find(item => item.category === 'Dice')!.title })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Wood Defense Die — Approved/ }))
    expect(screen.getByRole('heading', { name: 'Wood Defense Die — Approved' })).toBeTruthy()
    expect(screen.getByTestId('approved-model-preview')).toBeTruthy()
    expect(screen.getByText('Approved for Master Design Lab')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Place on board' })).toBeNull()
    expect(screen.getByRole('link', { name: /Download approved die/ }).getAttribute('href')).toMatch(/^\/approved\/dice\//)
    expect(onPlace).not.toHaveBeenCalled()
  })
  it('compares both versions and returns to the original approved entry without applying anything', () => {
    const onPlace = vi.fn()
    render(<ComponentLibrary open onClose={vi.fn()} cards={[]} onPlace={onPlace}/>)
    fireEvent.click(screen.getByRole('button', { name: /^Dice/ }))
    fireEvent.click(screen.getByRole('button', { name: /Wood defense · d8/ }))
    expect(screen.getByText('Previous approved · Still used in game')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Compare approved and previous' }))
    expect(screen.getByTestId('wood-comparison')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Return to selected version' }))
    expect(screen.getByTestId('previous-preview')).toBeTruthy()
    expect(screen.queryByTestId('approved-model-preview')).toBeNull()
    expect(onPlace).not.toHaveBeenCalled()
  })
})
