import { useEffect, useState } from 'react'
import type { GameState } from '../../../rules'
import type { CombatCommand } from '../../../rules/combatExchange'
import { dodgeUnavailable } from '../../../rules/combatExchange'
import { CATALOG } from '../../scene/playerBoardLab/componentCatalog'
import { originalCardUrl } from '../../scene/cardRendering/cardArtwork'
import { weaponAttackDefinition } from '../../../data/weaponAttacks'
import { PERFECT_GUARD } from '../../../data/perfectGuard'
import './CombatExchangeChrome.css'

const dodge = CATALOG.find(card => card.id === 'dodge-1')!
export function CombatExchangeChrome({ state, actor, onCommand, error }: {
  state: GameState; actor: string | null; onCommand: (command: CombatCommand) => void; error: string | null
}) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(timer) }, [])
  const pending = state.pendingAttack, exchange = pending?.exchange
  if (!pending || !exchange) return null
  const attacker = state.gladiators.find(g => g.id === pending.attackerId)!, defender = state.gladiators.find(g => g.id === pending.defenderId)!
  const active = exchange.stage === 'attack' ? attacker : defender
  const own = !actor || actor === active.team, busy = now < exchange.busyUntil
  const action = (type: 'roll-attack' | 'roll-armor' | 'begin-dodge' | 'cancel-selection' | 'finish-defense') => onCommand({ type, attackId: pending.id })
  const colors = exchange.attackDice.filter(d => d.active).map(d => d.color)
  const pool = [...new Set(colors)].map(color => `${colors.filter(c => c === color).length} ${color}`).join(' + ')
  const dodgeError = dodgeUnavailable(state)
  return <div className="combat-exchange" role="region" aria-label="Combat exchange">
    <div className="combat-exchange__status" role="status">
      {exchange.stage === 'preparing' ? 'Loading both combat trays…' : exchange.stage === 'returning' ? 'Combat resolved · returning dice' :
        busy ? 'Rolling dice…' : exchange.selection ? 'Select an attack die to reroll.' :
          `${active.name} · ${exchange.stage === 'attack' ? 'Attack' : 'Defense'}${own ? '' : ' · Waiting for opponent'}`}
    </div>
    {(defender.perfectGuard || state.lastCombat?.perfectGuard && pending.resolved) && <small role="status">
      {pending.resolved ? 'Perfect Guard prevented damage.' : `${attacker.name} reveals ${weaponAttackDefinition(pending.abilityId)?.name ?? 'Attack'} · ${defender.name} reveals Perfect Guard · ${PERFECT_GUARD.focusCost} Focus spent`}
    </small>}
    {own && !['preparing', 'returning'].includes(exchange.stage) && <div className="combat-exchange__actions">
      {exchange.stage === 'attack' ? <button disabled={busy} onClick={() => action('roll-attack')}>Roll · {pool}</button> : <>
        {weaponAttackDefinition(pending.abilityId)?.preventsReactions ? <small role="status">{dodgeError}</small> :
          defender.reactions?.includes('dodge-1') && <button className="combat-exchange__dodge" aria-label="Dodge I" title={dodgeError ?? '1 Stamina · Force one attack die to reroll'}
          disabled={busy || !!dodgeError || !!exchange.selection} onClick={() => action('begin-dodge')}>
          <img src={originalCardUrl(dodge)} alt="Dodge I reaction card"/><span>{exchange.dodgeUsed ? 'Used this attack' : 'Dodge I · 1 Stamina'}</span>
        </button>}
        {exchange.selection ? <button onClick={() => action('cancel-selection')}>Cancel selection</button> : <>
          {exchange.armorDice.some(d => d.active) && <button disabled={busy || exchange.armorRolled} onClick={() => action('roll-armor')}>
            {exchange.armorRolled ? 'Armor rolled' : `Roll Armor · ${exchange.armorDice.filter(d => d.active).length} dice`}</button>}
          <button disabled={busy || (!exchange.armorRolled && exchange.armorDice.some(d => d.active))} onClick={() => action('finish-defense')}>Finish Defense</button>
        </>}
      </>}
    </div>}
    {error && <small role="alert">{error}</small>}
  </div>
}
