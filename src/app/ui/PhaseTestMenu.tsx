import { boardPlaytestUrl } from '../multiplayer/client'
import { AttackSoundTester } from './AttackSoundTester'
import './PhaseTestMenu.css'

export type PhaseJumpTarget = 'draft' | 'deployment' | 'initiation' | 'movement'

const PHASES: { id: PhaseJumpTarget; label: string }[] = [
  { id: 'draft', label: 'Draft' },
  { id: 'deployment', label: 'Deployment' },
  { id: 'initiation', label: 'Initiation' },
  { id: 'movement', label: 'Movement' },
]

type Props = {
  /** Which phase button should look selected. */
  active: PhaseJumpTarget | 'combat' | null
  /** Combat practice uses the board app's existing mode switch. */
  onCombat?: () => void
  /**
   * Board-app handler for deployment / initiation (same document).
   * Draft always navigates to `/?setup=draft`.
   * When omitted (opening draft page), deployment/initiation navigate to the board.
   */
  onBoardPhase?: (phase: 'deployment' | 'initiation' | 'movement') => void
}

function draftUrl(): string {
  const params = new URLSearchParams(
    typeof location === 'undefined' ? '' : location.search,
  )
  params.set('setup', 'draft')
  params.delete('deployment')
  params.delete('initiation')
  params.delete('movement')
  params.delete('combat')
  params.delete('test')
  params.delete('skipDraft')
  const query = params.toString()
  return query ? `/?${query}` : '/?setup=draft'
}

function onDraftPage(): boolean {
  if (typeof location === 'undefined') return false
  return new URLSearchParams(location.search).get('setup') === 'draft'
}

/**
 * Top-bar playtest jump menu — Draft / Deployment / Initiation / Movement.
 * Lets you skip ahead without walking the full match flow.
 */
export function PhaseTestMenu({ active, onBoardPhase, onCombat }: Props) {
  const jump = (target: PhaseJumpTarget) => {
    if (target === 'draft') {
      if (onDraftPage() && active === 'draft') {
        location.reload()
        return
      }
      location.href = draftUrl()
      return
    }

    if (!onBoardPhase) {
      location.href = boardPlaytestUrl(location.search, {
        deployment: target === 'deployment' ? '1' : '',
        initiation: target === 'initiation' ? '1' : '',
        movement: target === 'movement' ? '1' : '',
        combat: '',
        test: '',
      })
      return
    }

    onBoardPhase(target)
  }

  return (
    <nav className="phase-test-menu" aria-label="Jump to phase">
      <span className="phase-test-menu__label">Jump to</span>
      <div className="phase-test-menu__buttons" role="group" aria-label="Match phases">
        {PHASES.map((phase) => (
          <button
            key={phase.id}
            type="button"
            className="phase-test-menu__btn"
            aria-pressed={active === phase.id}
            onClick={() => jump(phase.id)}
          >
            {phase.label}
          </button>
        ))}
        {(
          <button type="button" className="phase-test-menu__btn"
            aria-pressed={active === 'combat'} onClick={onCombat ?? (() => { location.href = boardPlaytestUrl(location.search, { combat: '1', deployment: '', initiation: '', movement: '', test: '' }) })}>
            Combat
          </button>
        )}
      </div>
      <AttackSoundTester />
    </nav>
  )
}
