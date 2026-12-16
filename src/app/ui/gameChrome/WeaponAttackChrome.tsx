import { useId, useRef, useState } from 'react'
import { WEAPON_DEFS } from '../../../data'
import type { AttackArtwork } from '../../../data/weaponAttacks'
import type { GameState } from '../../../rules'
import { abilityAttackPool, attackFocusGain, availableWeaponAttacks, weaponAttackUnavailable } from '../../../rules/weaponAttacks'
import { WeaponAttackDice } from './WeaponAttackDice'
import { WeaponAttackRange } from './WeaponAttackRange'
import './WeaponAttackChrome.css'

function Artwork({ art, className }: { art: AttackArtwork; className?: string }) {
  return <svg className={className} viewBox={art.viewBox} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <image href={art.src} width={art.width} height={art.height}/>
  </svg>
}
/** Reuse the actual gold Stamina / purple Focus emblems on the digital status bars. */
export function ResourceIcon({ kind }: { kind: 'health' | 'stamina' | 'focus' }) {
  const transparencyId = useId()
  const flameClipId = useId()
  return <svg className="weapon-ability__resource-icon" viewBox={kind === 'health' ? '270 102 280 267' : kind === 'stamina' ? '270 389 280 260' : '344 698 140 184'} aria-hidden="true">
    <defs>
      {kind === 'focus' && <clipPath id={flameClipId} clipPathUnits="userSpaceOnUse">
        {/* Isolate the original flame, excluding the surrounding gold laurel. */}
        <path d="M399 698H432L452 748 484 776V840L452 880H376L344 840V754L382 735Z"/>
      </clipPath>}
      <filter id={transparencyId} filterUnits="userSpaceOnUse" x="270" y={kind === 'health' ? 102 : kind === 'stamina' ? 389 : 667} width="280" height={kind === 'health' ? 267 : kind === 'stamina' ? 260 : 264} colorInterpolationFilters="sRGB">
        {/* Keep the original gold / purple pixels; make the dark backing transparent at render time. */}
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  4 0 0 0 -0.6"/>
      </filter>
    </defs>
    <image href="/models/props/digital-status/full.png" width="1536" height="1024" filter={`url(#${transparencyId})`}
      clipPath={kind === 'focus' ? `url(#${flameClipId})` : undefined}/>
  </svg>
}
export function WeaponAttackChrome({ state, attackerId, defenderId, onCommit }: {
  state: GameState; attackerId: string; defenderId: string; onCommit: (abilityId: string) => boolean
}) {
  const [hovered, setHovered] = useState<string | null>(null)
  const committing = useRef(false)
  const attacker = state.gladiators.find(g => g.id === attackerId)
  if (!attacker || state.pendingAttack) return null
  const abilities = availableWeaponAttacks(attacker)
  return <div className="weapon-attacks" role="region" aria-label="Weapon attacks">
    {abilities.map(ability => {
      const unavailable = weaponAttackUnavailable(state, attackerId, defenderId, ability.id, true)
      const focus = attackFocusGain(attacker, ability)
      const tipId = `weapon-attack-${ability.id}`
      return <div key={ability.id} className="weapon-ability"
        onMouseEnter={() => setHovered(ability.id)} onMouseLeave={() => setHovered(null)}>
        <button type="button" className="weapon-ability__button" aria-label={ability.name}
          aria-description={`${ability.staminaCost} Stamina`}
          aria-disabled={!!unavailable} aria-describedby={hovered === ability.id ? tipId : undefined}
          onFocus={() => setHovered(ability.id)} onBlur={() => setHovered(null)}
          onKeyDown={event => { if (event.key === 'Escape') setHovered(null) }}
          onClick={() => {
            if (unavailable || committing.current) return
            committing.current = true
            if (!onCommit(ability.id)) committing.current = false
          }}>
          <span className="weapon-ability__frame">
            <Artwork art={ability.icon} className="weapon-ability__icon"/>
            <span className="weapon-ability__cost"><ResourceIcon kind="stamina"/><span className="weapon-ability__cost-number">{ability.staminaCost}</span></span>
          </span>
          <span className="weapon-ability__name">{ability.buttonLabel ?? ability.name}</span>
        </button>
        {hovered === ability.id && <div id={tipId} role="tooltip" className="weapon-ability__tooltip">
          <div className="weapon-ability__tooltip-content">
            <div className="weapon-ability__title"><h3>{ability.name}</h3>
              <div className="weapon-ability__metadata">
                <span>{ability.weaponLabel ?? (ability.compatibleWeaponTypes === 'any' ? WEAPON_DEFS[attacker.weaponId]?.name : 'One-handed sword')}</span>
              </div>
            </div>
            <div className="weapon-ability__information">
              <p className="weapon-ability__description">{ability.description}</p>
              {ability.beforeMovementOnly && <p className="weapon-ability__focus">Can only be used before movement.</p>}
              {focus > 0 && <p className="weapon-ability__focus"><ResourceIcon kind="focus"/>Gain {focus} Focus.</p>}
              <div className="weapon-ability__summary">
                <WeaponAttackDice pool={abilityAttackPool(attacker, ability)} standard={ability.dice === 'equipped-weapons'}/>
                <WeaponAttackRange range={ability.range} targetCount={ability.targeting.count}/>
              </div>
              {unavailable && <p className="weapon-ability__unavailable">{unavailable}</p>}
            </div>
          </div>
        </div>}
      </div>
    })}
  </div>
}
