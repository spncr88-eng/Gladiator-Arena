import { useId, useState } from 'react'
import { PERFECT_GUARD } from '../../../data/perfectGuard'
import type { GameState } from '../../../rules'
import { perfectGuardUnavailable } from '../../../rules/perfectGuard'
import { ResourceIcon } from './WeaponAttackChrome'
import { WeaponAttackRange } from './WeaponAttackRange'
import { BeforeAttackIcon, PerfectGuardIcon } from './PerfectGuardIcon'
import './WeaponAttackChrome.css'
import './PerfectGuardChrome.css'

export function PerfectGuardChrome({ state, gladiatorId, actor, onDeclare, onPass }: {
  state: GameState; gladiatorId: string | null; actor: string | null; onDeclare: (id: string) => boolean; onPass?: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const tipId = useId()
  const fighter = state.gladiators.find(g => g.id === gladiatorId)
  if (!fighter || fighter.defeated || state.pendingAttack || state.phase !== 'activation' || (actor && actor !== fighter.team)) return null
  if ((fighter.focus ?? 0) < PERFECT_GUARD.focusCost) return onPass
    ? <div className="weapon-attacks"><button type="button" className="perfect-guard__pass" onClick={onPass}>Pass</button></div> : null
  const unavailable = perfectGuardUnavailable(state, fighter.id)
  return <div className="weapon-attacks" role="region" aria-label={`${fighter.name} abilities`}>
    {onPass && <div className="perfect-guard__response"><button type="button" onClick={onPass}>Pass</button></div>}
    <div className="weapon-ability perfect-guard" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <button type="button" className="weapon-ability__button" aria-label="Perfect Guard"
        aria-description={`${PERFECT_GUARD.focusCost} Focus${fighter.perfectGuard ? ' · Guard ready' : ''}`}
        aria-disabled={!!unavailable} aria-describedby={hovered ? tipId : undefined}
        onFocus={() => setHovered(true)} onBlur={() => setHovered(false)}
        onKeyDown={event => { if (event.key === 'Escape') setHovered(false) }}
        onClick={() => { if (!unavailable) onDeclare(fighter.id) }}>
        <span className="weapon-ability__frame">
          <PerfectGuardIcon/>
          <span className="weapon-ability__cost perfect-guard__cost"><ResourceIcon kind="focus"/>
            <span className="weapon-ability__cost-number">{PERFECT_GUARD.focusCost}</span>
          </span>
        </span>
        <span className="weapon-ability__name">{PERFECT_GUARD.name}</span>
      </button>
      {fighter.perfectGuard && <span className="perfect-guard__ready" role="status">Guard ready</span>}
      {hovered && <div id={tipId} role="tooltip" className="weapon-ability__tooltip">
        <div className="weapon-ability__tooltip-content">
          <div className="weapon-ability__title"><h3>{PERFECT_GUARD.name}</h3>
            <div className="weapon-ability__metadata"><span>{PERFECT_GUARD.subtitle}</span></div>
          </div>
          <div className="weapon-ability__information">
            <p className="weapon-ability__description">{PERFECT_GUARD.description}</p>
            <div className="weapon-ability__summary">
              <div className="perfect-guard__timing">
                <span className="weapon-ability__summary-heading">Timing</span>
                <div className="perfect-guard__timing-detail"><BeforeAttackIcon/><span>{PERFECT_GUARD.timing}</span></div>
              </div>
              <WeaponAttackRange range={0} targetCount={1}/>
            </div>
            {unavailable && <p className={fighter.perfectGuard ? 'weapon-ability__focus' : 'weapon-ability__unavailable'}>{unavailable}</p>}
          </div>
        </div>
      </div>}
    </div>
  </div>
}
