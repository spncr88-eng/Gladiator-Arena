import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { GameState, Rng } from '../rules'
import type { TeamId } from '../data'
import { useCombatImpact } from './useCombatImpact'
import { applyCombatCommand, type CombatCommand } from '../rules/combatExchange'
import type { TableSheets } from './scene/tableCharacterSheets'
import type { CardPlacement } from './scene/tabletopEquipment'
import type { AttackTrayRollState } from './scene/attackTrayRoll'
import { attackResourceSheets, resetAttackResources, weaponAttackState } from './weaponAttackAdapter'
import { prepareAttackDiceLoadingSound } from './scene/attackDiceLoadingSound'
import { sendCombat, useRoom } from './multiplayer/client'
import { CombatCommandSender } from './combatCommandSender'
import { besideFightersTrayPlace } from './scene/linkedTrayPlacement'

export function useWeaponAttackFlow({ state, setState, sheets, setSheets, rng, onTrayState, localActor = null }: {
  state: GameState; setState: Dispatch<SetStateAction<GameState>>;
  sheets: TableSheets; setSheets: Dispatch<SetStateAction<TableSheets>>; rng: Rng;
  onTrayState: (state: AttackTrayRollState | null) => void;
  localActor?: TeamId | null;
}) {
  const [cards, onEquipmentChange] = useState<readonly CardPlacement[]>([])
  const [error, setError] = useState<string | null>(null)
  const room = useRoom(), actor = room.active ? room.seat === 0 ? 'D' : 'A' : localActor
  const online = room.active
  const hammerImpact = useCombatImpact(state)
  const combatState = state.pendingAttack ? state : weaponAttackState(state, sheets, cards)
  const latest = useRef({ state, combatState, sheets, rng, setState, setSheets, actor, online })
  useLayoutEffect(() => { latest.current = { state, combatState, sheets, rng, setState, setSheets, actor, online } }, [state, combatState, sheets, rng, setState, setSheets, actor, online])
  const [sender] = useState(() => new CombatCommandSender(sendCombat, setError))
  const command = useCallback((action: CombatCommand): boolean => {
    const current = latest.current
    if (action.type === 'commit' || action.type === 'choose-attack') {
      const trayPose = besideFightersTrayPlace(current.combatState, action.attackerId, action.defenderId)
      if (!trayPose) { setError('Move a gladiator to make room for the combat trays.'); return false }
      action = { ...action, trayPose }
    }
    if (current.online) return sender.enqueue(action)
    const result = applyCombatCommand(['commit', 'choose-attack', 'perfect-guard', 'target', 'pass-guard', 'cancel-target'].includes(action.type) ? current.combatState : current.state, action, current.actor, Date.now(), current.rng)
    if (!result.ok) { setError(result.error); return false }
    current.state = result.state
    current.combatState = result.state
    current.setState(result.state)
    if (!['move-trays', 'release-trays', 'toggle-tray-lift'].includes(action.type)) {
      let resources = current.sheets
      for (const fighter of result.state.gladiators) resources = attackResourceSheets(resources, result.state, fighter.id)
      current.sheets = resources
      current.setSheets(resources)
      if (!current.state.playtest.combatPractice) {
        try { localStorage.setItem('arena-character-sheets-v1', JSON.stringify(resources)) } catch { /* Live state remains available. */ }
      }
    }
    setError(null)
    return true
  }, [sender])
  useEffect(() => {
    if (room.active || !state.pendingAttack?.exchange || !['preparing', 'returning'].includes(state.pendingAttack.exchange.stage)) return
    const pending = state.pendingAttack
    const timer = setTimeout(() => command({ type: 'advance', attackId: pending.id }), Math.max(0, pending.exchange!.busyUntil - Date.now()) + 20)
    return () => clearTimeout(timer)
  }, [state.pendingAttack, room.active, command])
  const commit = (attackerId: string, defenderId: string, abilityId: string) => {
    void prepareAttackDiceLoadingSound()
    return command({ type: 'choose-attack', attackerId, defenderId, abilityId })
  }
  const finish = () => !latest.current.state.pendingAttack
  const reset = (focus?: number) => {
    const next = resetAttackResources(sheets, focus)
    setSheets(next)
    try { localStorage.setItem('arena-character-sheets-v1', JSON.stringify(next)) } catch { /* Keep live counters. */ }
  }
  const syncEquipment = useCallback((game: GameState) => game.pendingAttack ? game : weaponAttackState(game, sheets, cards), [sheets, cards])
  return { combatState, syncEquipment, commit, command, actor, error, finish, reset, hammerImpact, onRollState: onTrayState, onEquipmentChange }
}
