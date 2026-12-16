import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { DIE_COLOR_LABELS, type PlaytestSettings } from '../../../data'
import { FOCUS_CONFIG } from '../../../data/focus'
import type { GameState, GladiatorState } from '../../../rules'
import type { ArenaMiniatures } from '../../scene/ArenaMiniaturePicker'
import type { MiniatureId } from '../../scene/gladiatorModels'
import { ResourceIcon } from './WeaponAttackChrome'
import { CombatPortrait } from './CombatPortrait'
import { combatPanelPair, combatPanelPools, combatPanelStatuses, diceRating, type CombatPanelStatus, type PanelDicePool } from './combatPanelModel'
import './GladiatorCombatPanels.css'

const CombatPoolPreview = lazy(() => import('./CombatPoolPreview'))

function ResourceBar({ kind, current, max }: { kind: 'health' | 'stamina' | 'focus'; current: number; max: number }) {
  const bar = useRef<HTMLDivElement>(null), previous = useRef(current)
  useEffect(() => {
    const before = previous.current
    previous.current = current
    if (before === current || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const tint = kind === 'health' && current < before ? '#f34b42' : kind === 'focus' ? '#b985db' : kind === 'stamina' ? '#e9bf59' : '#a9bc80'
    const animation = bar.current?.animate?.([{ boxShadow: `inset 0 0 18px ${tint}, 0 0 7px ${tint}80` }, { boxShadow: 'inset 0 0 0 transparent, 0 0 0 transparent' }], { duration: 600, easing: 'ease-out' })
    return () => animation?.cancel()
  }, [current, kind])
  const label = kind[0].toUpperCase() + kind.slice(1)
  const fraction = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0
  return <div className={`combatant-panel__resource combatant-panel__resource--${kind}`}>
    <ResourceIcon kind={kind}/>
    <div ref={bar} className="combatant-panel__bar" role="meter" aria-label={label}
      aria-valuemin={0} aria-valuemax={Math.max(0, max)} aria-valuenow={current} aria-valuetext={`${current} of ${max}`}>
      <span className="combatant-panel__fill" style={{ width: `${fraction * 100}%` }}/>
      <span className="combatant-panel__value">{current}<span> / </span>{max}</span>
    </div>
  </div>
}

function RatingIcon({ kind }: { kind: 'attack' | 'armor' }) {
  return <svg className="combatant-panel__rating-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    {kind === 'armor' ? <path d="M16 3C12 6 7 7 4 7v10c0 6 7 10 12 13 5-3 12-7 12-13V7c-3 0-8-1-12-4Z"/> : <>
      <path d="m5 3 6 3 15 18-3 3L7 9Zm-1 20 7 6m-4-3-4 4"/>
      <path d="m27 3-6 3L6 24l3 3L25 9Zm1 20-7 6m4-3 4 4"/>
    </>}
  </svg>
}

function Inspectable({ label, className, children, tooltip }: { label: string; className?: string; children: ReactNode; tooltip: ReactNode }) {
  const [open, setOpen] = useState(false), id = useId()
  return <div className={className} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" aria-label={label} aria-describedby={open ? id : undefined}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)}
      onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); event.stopPropagation() } }}>{children}</button>
    {open && <div className="combatant-panel__tooltip" role="tooltip" id={id}>{tooltip}</div>}
  </div>
}

function Rating({ kind, pool, settings }: { kind: 'attack' | 'armor'; pool: PanelDicePool; settings: PlaytestSettings }) {
  const value = diceRating(pool, kind, settings), label = kind === 'attack' ? 'Attack' : 'Armor'
  const colors = [...new Set(pool.map(die => die.color))]
  const description = colors.map(color => `${pool.filter(die => die.color === color).reduce((sum, die) => sum + die.count, 0)} × ${DIE_COLOR_LABELS[color]}`).join(' · ')
  return <Inspectable className="combatant-panel__rating" label={`${label} rating ${value}`} tooltip={<>
    <strong>{label} · {value}</strong>
    <Suspense fallback={null}><CombatPoolPreview pool={pool}/></Suspense>
    <p>{description || `No ${kind === 'attack' ? 'weapon' : 'passive armor'} dice equipped.`}</p>
    <p>{kind === 'attack' ? 'Standard equipped weapon pool. Sum of damage across all eight faces of each die.' : 'Equipped passive armor pool. Sum of blocks across all eight faces of each die.'}</p>
    <small>Informational rating, not a roll result or damage forecast.</small>
  </>}>
    <span className="combatant-panel__rating-total"><RatingIcon kind={kind}/><strong>{value}</strong></span>
    <span className="combatant-panel__rating-label">{label}</span>
  </Inspectable>
}

export function GladiatorCombatPanel({ fighter, role, character, settings, statuses }: {
  fighter: GladiatorState; role: 'attacker' | 'defender'; character: MiniatureId; settings: PlaytestSettings; statuses: CombatPanelStatus[]
}) {
  const pools = combatPanelPools(fighter)
  return <section className={`combatant-panel combatant-panel--${role}`} aria-label={`${role === 'attacker' ? 'Attacker' : 'Defender'}: ${fighter.name}`}>
    <div className="combatant-panel__body">
      <CombatPortrait character={character} name={fighter.name}/>
      <div className="combatant-panel__details">
        <h2>{fighter.name}</h2><p className="combatant-panel__role">{role === 'attacker' ? 'Attacker' : 'Defender'}</p>
        <ResourceBar kind="health" current={fighter.health} max={fighter.healthMax}/>
        <ResourceBar kind="stamina" current={fighter.stamina} max={fighter.staminaMax}/>
        <ResourceBar kind="focus" current={fighter.focus ?? 0} max={fighter.focusMax ?? FOCUS_CONFIG.maximum}/>
      </div>
    </div>
    {!!statuses.length && <div className="combatant-panel__statuses" aria-label="Active status effects">
      {statuses.map(status => <Inspectable key={status.id} label={status.label} tooltip={<><strong>{status.label}</strong><p>{status.description}</p></>}>
        {status.label}
      </Inspectable>)}
    </div>}
    <div className="combatant-panel__ratings">
      <Rating kind="attack" pool={pools.attack} settings={settings}/><Rating kind="armor" pool={pools.armor} settings={settings}/>
    </div>
  </section>
}

export function GladiatorCombatPanels({ state, miniatures }: { state: GameState; miniatures: ArenaMiniatures }) {
  const pair = combatPanelPair(state)
  if (!pair) return null
  return <div className="combatant-panels">
    {(['attacker', 'defender'] as const).map(role => <GladiatorCombatPanel key={`${role}:${pair[role].id}`} role={role}
      fighter={pair[role]} character={miniatures[pair[role].team]} settings={state.playtest} statuses={combatPanelStatuses(state, pair[role])}/>)}
  </div>
}
