// @vitest-environment jsdom
import { beforeAll, afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ComponentLibrary } from './ComponentLibrary'
import { CATALOG } from './componentCatalog'

vi.mock('./ComponentPieces', () => ({ PiecePreview: ({ spec }: { spec: { title: string } }) => <div data-testid="approved-preview">{spec.title} preview</div> }))
vi.mock('./GladiatorPreview', () => ({ GladiatorPreview: () => <div>Miniature</div> }))
vi.mock('./WoodDefenseReview', () => ({
  WoodDefenseCandidatePreview: () => <div data-testid="candidate-preview">Candidate 3D preview</div>,
  WoodDefenseComparison: () => <div data-testid="wood-comparison">Approved and candidate 3D previews</div>,
}))

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  Element.prototype.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(cleanup)

describe('library-only wooden die review', () => {
  it('preserves existing library and Dice defaults, then exposes an unapproved candidate without placement', () => {
    const onPlace = vi.fn()
    render(<ComponentLibrary open onClose={vi.fn()} cards={[]} onPlace={onPlace}/>)
    expect(screen.getByRole('heading', { name: 'Varro' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Dice/ }))
    expect(screen.getByRole('heading', { name: CATALOG.find(item => item.category === 'Dice')!.title })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Wood Defense Die — Review Candidate/ }))
    expect(screen.getByRole('heading', { name: 'Wood Defense Die — Review Candidate' })).toBeTruthy()
    expect(screen.getByTestId('candidate-preview')).toBeTruthy()
    expect(screen.getByText('Unapproved review candidate')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Place on board' })).toBeNull()
    expect(screen.getByRole('link', { name: /Download unapproved candidate/ }).getAttribute('href')).toMatch(/^\/experiments\//)
    expect(onPlace).not.toHaveBeenCalled()
  })
  it('compares both versions and returns to the original approved entry without applying anything', () => {
    const onPlace = vi.fn()
    render(<ComponentLibrary open onClose={vi.fn()} cards={[]} onPlace={onPlace}/>)
    fireEvent.click(screen.getByRole('button', { name: /^Dice/ }))
    fireEvent.click(screen.getByRole('button', { name: /Wood defense · d8/ }))
    expect(screen.getByText('Current approved version')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Compare approved and candidate' }))
    expect(screen.getByTestId('wood-comparison')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Return to selected version' }))
    expect(screen.getByTestId('approved-preview')).toBeTruthy()
    expect(screen.queryByTestId('candidate-preview')).toBeNull()
    expect(onPlace).not.toHaveBeenCalled()
  })
})
