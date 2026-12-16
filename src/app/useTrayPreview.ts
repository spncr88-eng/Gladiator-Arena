import { useCallback, useEffect, useState } from 'react'
import type { GameState } from '../rules'
import { applyCombatCommand, type CombatCommand, type CombatDie } from '../rules/combatExchange'
import { createRng } from '../rules/rng'
import { combatTrayPoseAt, linkedTrayPairKey, linkedTrayPlace, clampCombatTrayPose } from '../rules/combatTrayGlide'
import { besideFightersTrayPlace, openingLinkedTrayPlace } from './scene/linkedTrayPlacement'
import { readLinkedTrayPlace, rememberLinkedTrayPlace } from './scene/linkedTrayMemory'
import { equippedAttackPool } from '../rules/weaponAttacks'
import { COMBAT_RETURN_MS } from '../data/combatTiming'
import { combatTrayReturnRiseMs, openingCombatTraySchedule } from '../rules/combatTrayLift'
import { prepareAttackDiceLoadingSound } from './scene/attackDiceLoadingSound'
import { TraySlam, type TraySlamSettings } from './scene/traySlam'
import { prepareTraySlamSound } from './scene/traySlamSound'

export type TrayPreviewPlacement = 'original' | 'beside'

/** A local visual rehearsal; never dispatches combat or writes match resources. */
export function useTrayPreview(combatState: GameState) {
  const [preview, setPreview] = useState<GameState | null>(null)
  const [slam, setSlam] = useState<TraySlam | null>(null)
  const realCombat = !!combatState.pendingAttack
  const reset = useCallback(() => { setPreview(null); setSlam(null) }, [])
  useEffect(() => { if (realCombat) reset() }, [realCombat, reset])
  const exchange = preview?.pendingAttack?.exchange
  useEffect(() => {
    if (!exchange || !['preparing', 'returning'].includes(exchange.stage) || (slam && exchange.stage === 'preparing')) return
    const timer = setTimeout(() => setPreview(current => {
      const pending = current?.pendingAttack
      if (!current || !pending?.exchange) return current
      if (pending.exchange.stage === 'returning') return null
      return { ...current, pendingAttack: { ...pending, exchange: { ...pending.exchange, stage: 'attack' } } }
    }), Math.max(0, exchange.busyUntil - Date.now()))
    return () => clearTimeout(timer)
  }, [exchange, slam])
  const fighters = combatState.gladiators.filter(g => ['A', 'B', 'C', 'D'].includes(g.team))
  const start = (settings?: TraySlamSettings, placement: TrayPreviewPlacement = 'original') => {
    if (realCombat) return
    const now = Date.now()
    if (preview && !settings) {
      if (exchange?.stage !== 'attack') return
      const pending = preview.pendingAttack!
      if (!slam && pending.abilityId === 'tray-preview') {
        rememberLinkedTrayPlace(linkedTrayPairKey(preview, pending.attackerId, pending.defenderId), linkedTrayPlace(combatTrayPoseAt(exchange, now), exchange.lift?.lowered === true))
      }
      setPreview({ ...preview, pendingAttack: { ...preview.pendingAttack!, exchange: {
        ...exchange, pose: combatTrayPoseAt(exchange, now), glide: undefined,
        stage: 'returning', returningAt: now, busyUntil: now + COMBAT_RETURN_MS + combatTrayReturnRiseMs(exchange.lift, now),
      } } })
      return
    }
    if (fighters.length < 2 || (preview && (!slam || exchange?.stage !== 'attack'))) return
    void prepareAttackDiceLoadingSound()
    const beside = placement === 'beside'
    const declaration = combatState.attackDeclaration
    const attacker = beside ? fighters.find(g => g.id === (declaration?.attackerId ?? combatState.activeGladiatorId)) ?? fighters[0] : fighters[0]
    const defender = beside ? fighters.find(g => g.id === declaration?.defenderId) ?? fighters.find(g => g !== attacker)! : fighters[1]
    const pool = equippedAttackPool(attacker)
    const key = linkedTrayPairKey(combatState, attacker.id, defender.id)
    const preferred = exchange ? combatTrayPoseAt(exchange, now) : readLinkedTrayPlace(key) ?? combatState.linkedTrayPlaces?.[key]
    const pose = beside ? besideFightersTrayPlace(combatState, attacker.id, defender.id)
      : openingLinkedTrayPlace(combatState, attacker.id, defender.id, preferred)
    if (!pose) return
    if (settings) prepareTraySlamSound()
    // Wait for actual rendered contact, including on a cold first frame.
    setSlam(settings ? new TraySlam({ ...settings }, () => setPreview(current => {
      const pending = current?.pendingAttack
      if (!current || pending?.id !== -now || pending.exchange?.stage !== 'preparing') return current
      return { ...current, pendingAttack: { ...pending, exchange: { ...pending.exchange, stage: 'attack' } } }
    })) : null)
    const dice = (entries: readonly { color: CombatDie['color']; count: number }[], side: string): CombatDie[] =>
      entries.flatMap(entry => Array.from({ length: entry.count }, () => entry.color))
        .map((color, index) => ({ id: `preview-${side}-${index}`, color, active: true }))
    setPreview({ ...combatState, pendingAttack: {
      id: -now, attackerId: attacker.id, defenderId: defender.id, abilityId: beside ? 'tray-preview-beside' : 'tray-preview', pool,
      exchange: { stage: 'preparing', startedAt: now,
        ...(settings ? { busyUntil: now, lift: { from: 0, lowered: true, at: now } } : openingCombatTraySchedule(pose, now)),
        attackDice: dice(pool, 'attack'), armorDice: dice(defender.armorPool ?? [], 'armor'),
        armorRolled: false, dodgeUsed: false, selection: null, pose: clampCombatTrayPose(pose), events: [] },
    } })
  }
  const onCommand = useCallback((command: CombatCommand) => {
    if (!['move-trays', 'release-trays', 'toggle-tray-lift'].includes(command.type)) return
    setPreview(current => {
      const pending = current?.pendingAttack
      if (!current || pending?.exchange?.stage !== 'attack') return current
      const result = applyCombatCommand(current, command, null, Date.now(), createRng())
      return result.ok ? result.state : current
    })
  }, [])
  return { state: realCombat ? null : preview, phase: exchange?.stage ?? 'home',
    disabled: realCombat || fighters.length < 2 || exchange?.stage === 'preparing' || exchange?.stage === 'returning',
    toggle: (placement?: TrayPreviewPlacement) => start(undefined, placement),
    slam: preview && !realCombat ? slam : null, testSlam: (settings: TraySlamSettings) => start(settings),
    onCommand, reset }
}
