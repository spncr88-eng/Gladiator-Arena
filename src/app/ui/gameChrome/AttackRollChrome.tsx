import type { AttackTrayRollState } from '../../scene/attackTrayRoll'
import { prepareAttackDiceLoadingSound } from '../../scene/attackDiceLoadingSound'
import './AttackCommitChrome.css'
import './AttackRollChrome.css'

export function AttackRollChrome({ state, onEnd, requireRoll = false }: { state: AttackTrayRollState | null; onEnd: () => void; requireRoll?: boolean }) {
  const phase = state?.phase ?? 'loading'
  const colors = state?.colors ?? []
  const label = phase === 'rolling' ? 'Rolling…' : phase === 'rolled' ? 'Rolled' : 'Roll'
  const description = [...new Set(colors)].map(color => `${colors.filter(value => value === color).length} ${color}`).join(', ')
  return <div className="attack-commit" role="region" aria-label="Attack dice">
    <div className="attack-commit__frame"><div className="attack-commit__inner attack-roll__inner">
      {phase === 'loading' ? <p className="attack-roll__waiting" role="status">Bringing dice to the tray…</p> :
        <div className="attack-roll__pool" role="group" aria-label={`Attack dice pool: ${description}`}>
          <span className="attack-commit__dice" aria-hidden="true">
            {colors.map((color, index) => <span key={index} className={`die-face attack-commit__die ${color}`}>
              <span className="attack-commit__pip" />
            </span>)}
          </span>
          <span className="attack-roll__count">{colors.length} {colors.length === 1 ? 'die' : 'dice'}</span>
        </div>}
      <button type="button" className="attack-roll__end" disabled={phase === 'rolling' || (requireRoll && phase !== 'rolled')} onClick={onEnd}>End attack</button>
      {phase !== 'loading' && <button type="button" className="attack-commit__strike attack-roll__button"
        disabled={phase !== 'ready' || !colors.length}
        aria-label={`${label} ${colors.length} attack dice${description ? `: ${description}` : ''}`}
        onClick={() => { void prepareAttackDiceLoadingSound(); state?.roll() }}>
        {label}
      </button>}
    </div></div>
  </div>
}
