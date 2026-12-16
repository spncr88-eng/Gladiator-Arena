import type { DieColor, TeamId } from '../data'
import { COMBAT_RETURN_MS } from '../data/combatTiming'
import { weaponAttackDefinition } from '../data/weaponAttacks'
import type { TrayGlidePlan } from '../data/trayGlideMotion'
import { acceptCombatTrayGlide, clampCombatTrayPose, combatTrayPoseAt, linkedTrayPairKey, linkedTrayPlace, type LinkedTrayPlace } from './combatTrayGlide'
import { combatTrayReturnRiseMs, toggleCombatTrayLift, openingCombatTraySchedule, type CombatTrayLift } from './combatTrayLift'
import { rollCustomDie, type RolledFace } from './diceRoll'
import type { IntentResult } from './intents'
import type { Rng } from './rng'
import type { GameState } from './types'
import { commitWeaponAttack, finishWeaponAttack, resolveCommittedAttack } from './weaponAttacks'
import { declarePerfectGuard } from './perfectGuard'
import { applyAttackDeclaration, type AttackDeclarationCommand } from './attackDeclaration'
import { chooseAttack } from './attackChoice'

export type CombatDie = { id: string; color: DieColor; active: boolean; result?: RolledFace }
export type CombatRollEvent = { sequence: number; at: number; side: 'attack' | 'armor'; ids: string[]; results: RolledFace[]; seed: number }
export type CombatExchange = {
  stage: 'preparing' | 'attack' | 'defense' | 'returning'
  startedAt: number; busyUntil: number; returningAt?: number
  attackDice: CombatDie[]; armorDice: CombatDie[]; armorRolled: boolean
  dodgeUsed: boolean; selection: { purpose: 'dodge'; eligibleIds: string[] } | null
  pose: { x: number; z: number; yaw: number }
  lift?: CombatTrayLift
  glide?: TrayGlidePlan
  events: CombatRollEvent[]
}
export type CombatCommand =
  | AttackDeclarationCommand
  | { type: 'perfect-guard'; gladiatorId: string }
  | { type: 'commit'; attackerId: string; defenderId: string; abilityId: string; trayPose?: LinkedTrayPlace }
  | { type: 'choose-attack'; attackerId: string; defenderId: string; abilityId: string; trayPose?: LinkedTrayPlace }
  | { type: 'roll-attack' | 'roll-armor' | 'begin-dodge' | 'cancel-selection' | 'finish-defense' | 'advance' | 'toggle-tray-lift'; attackId: number }
  | { type: 'select-die'; attackId: number; dieId: string }
  | { type: 'move-trays'; attackId: number; pose: CombatExchange['pose'] }
  | { type: 'release-trays'; attackId: number; pose: CombatExchange['pose']; glide: TrayGlidePlan | null }

function dice(pool: readonly { color: DieColor; count: number }[], prefix: string): CombatDie[] {
  return pool.flatMap(entry => Array.from({ length: entry.count }, () => entry.color))
    .map((color, i) => ({ id: `${prefix}-${i}`, color, active: true }))
}
export function dodgeUnavailable(state: GameState): string | null {
  const pending = state.pendingAttack, exchange = pending?.exchange
  const defender = state.gladiators.find(g => g.id === pending?.defenderId)
  if (!exchange || exchange.stage !== 'defense') return 'Wait for the defender phase.'
  const ability = weaponAttackDefinition(pending.abilityId)
  if (ability?.preventsReactions) return `${ability.name} prevents reactions.`
  if (!defender?.reactions?.includes('dodge-1')) return 'Dodge I is not equipped.'
  if (exchange.dodgeUsed) return 'Used this attack.'
  if (defender.stamina < 1) return 'Requires 1 Stamina.'
  if (!exchange.attackDice.some(d => d.active && d.result)) return 'No eligible attack dice.'
  return null
}
/** Pure authoritative transaction. Visual animations consume these events, never produce results. */
export function applyCombatCommand(state: GameState, command: CombatCommand, actor: TeamId | null, now: number, rng: Rng): IntentResult {
  if (command.type === 'target' || command.type === 'pass-guard' || command.type === 'cancel-target' || command.type === 'perfect-guard' || command.type === 'choose-attack') {
    const result = command.type === 'choose-attack'
      ? chooseAttack(state, command.attackerId, command.defenderId, command.abilityId, command.trayPose, actor)
      : command.type === 'perfect-guard' ? declarePerfectGuard(state, command.gladiatorId, actor)
      : applyAttackDeclaration(state, command, actor)
    if (!result.ok) return result
    const declaration = result.state.attackDeclaration
    if (!declaration?.defenderReady || !declaration.attackChoice) return result
    // Original choices were owner-validated. Reveal them together, exactly once.
    return applyCombatCommand(result.state, { type: 'commit', attackerId: declaration.attackerId,
      defenderId: declaration.defenderId, ...declaration.attackChoice }, null, now, rng)
  }
  const fail = (error: string): IntentResult => ({ ok: false, error })
  if (command.type === 'commit') {
    if (command.trayPose && ![command.trayPose.x, command.trayPose.z, command.trayPose.yaw].every(Number.isFinite)) return fail('Invalid tray position.')
    if (actor && state.gladiators.find(g => g.id === command.attackerId)?.team !== actor) return fail('Only the attacker may commit.')
    const result = commitWeaponAttack(state, command.attackerId, command.defenderId, command.abilityId)
    if (!result.ok) return result
    const pending = result.state.pendingAttack!
    const armor = state.gladiators.find(g => g.id === command.defenderId)?.armorPool ?? []
    pending.exchange = { stage: 'preparing', startedAt: now, ...openingCombatTraySchedule(command.trayPose, now),
      attackDice: dice(pending.pool, `${pending.id}-attack`), armorDice: dice(armor, `${pending.id}-armor`),
      armorRolled: false, dodgeUsed: false, selection: null, pose: clampCombatTrayPose(command.trayPose ?? { x: 0, z: 0, yaw: 0 }), events: [] }
    return result
  }
  const pending = state.pendingAttack, old = pending?.exchange
  if (!pending || pending.id !== command.attackId || !old) return fail('This exchange has ended.')
  const exchange = { ...old, pose: combatTrayPoseAt(old, now), glide: undefined as TrayGlidePlan | undefined }
  let next = { ...state, pendingAttack: { ...pending, exchange } }
  if (command.type === 'advance') {
    if (now < exchange.busyUntil) return fail('Combat is still animating.')
    if (exchange.stage === 'returning') return finishWeaponAttack(state, pending.id)
    if (exchange.stage !== 'preparing') return fail('No phase transition is pending.')
    exchange.stage = 'attack'
    return { ok: true, state: next }
  }
  const activeId = exchange.stage === 'attack' ? pending.attackerId : pending.defenderId
  if (actor && state.gladiators.find(g => g.id === activeId)?.team !== actor) return fail('Wait for your combat phase.')
  if (now < exchange.busyUntil || ['preparing', 'returning'].includes(exchange.stage)) return fail('Wait for the dice and trays to settle.')
  if (command.type === 'toggle-tray-lift') {
    exchange.lift = toggleCombatTrayLift(exchange.lift, now)
  } else if (command.type === 'move-trays' || command.type === 'release-trays') {
    if (exchange.stage !== 'attack' || exchange.events.length) return fail('The trays are locked.')
    if (![command.pose.x, command.pose.z, command.pose.yaw].every(Number.isFinite)) return fail('Invalid tray position.')
    exchange.pose = clampCombatTrayPose(command.pose)
    if (command.type === 'release-trays' && !exchange.lift?.lowered) {
      exchange.glide = acceptCombatTrayGlide(command.glide, exchange.pose, now)
    }
  } else if (command.type === 'begin-dodge') {
    const error = dodgeUnavailable(state)
    if (error || exchange.selection) return fail(error ?? 'Already selecting a die.')
    exchange.selection = { purpose: 'dodge', eligibleIds: exchange.attackDice.filter(d => d.active && d.result).map(d => d.id) }
  } else if (command.type === 'cancel-selection') {
    if (!exchange.selection) return fail('No selection is active.')
    exchange.selection = null
  } else if (command.type === 'finish-defense') {
    if (exchange.stage !== 'defense' || exchange.selection || (!exchange.armorRolled && exchange.armorDice.some(d => d.active))) return fail('Finish reactions and roll armor first.')
    exchange.stage = 'returning'; exchange.returningAt = now
    next.linkedTrayPlaces = { ...state.linkedTrayPlaces, [linkedTrayPairKey(state, pending.attackerId, pending.defenderId)]: linkedTrayPlace(exchange.pose, exchange.lift?.lowered === true) }
    exchange.busyUntil = now + COMBAT_RETURN_MS + combatTrayReturnRiseMs(exchange.lift, now)
    next.pendingAttack.rolls = exchange.attackDice.filter(d => d.active && d.result).map(d => d.result!)
    return resolveCommittedAttack(next, pending.id, rng)
  } else {
    let side: 'attack' | 'armor', ids: string[]
    if (command.type === 'roll-attack') {
      if (exchange.stage !== 'attack' || exchange.events.length) return fail('Attack dice already rolled.')
      side = 'attack'; ids = exchange.attackDice.filter(d => d.active).map(d => d.id); exchange.stage = 'defense'
    } else if (command.type === 'roll-armor') {
      if (exchange.stage !== 'defense' || exchange.armorRolled || exchange.selection) return fail('Armor cannot roll now.')
      side = 'armor'; ids = exchange.armorDice.filter(d => d.active).map(d => d.id); exchange.armorRolled = true
    } else if (command.type === 'select-die') {
      const error = dodgeUnavailable(state)
      if (error || !exchange.selection?.eligibleIds.includes(command.dieId) || !exchange.attackDice.some(die => die.id === command.dieId && die.active && die.result)) return fail(error ?? 'Select a highlighted attack die.')
      side = 'attack'; ids = [command.dieId]; exchange.selection = null; exchange.dodgeUsed = true
      next = { ...next, gladiators: next.gladiators.map(g => g.id === pending.defenderId ? { ...g, stamina: g.stamina - 1 } : g) }
    } else return fail('Unknown combat action.')
    if (!ids.length) return fail('There are no eligible dice.')
    const key = side === 'attack' ? 'attackDice' : 'armorDice'
    exchange[key] = exchange[key].map(die => ids.includes(die.id) ? { ...die, result: rollCustomDie(die.color, state.playtest, rng) } : die)
    const results = exchange[key].filter(d => ids.includes(d.id)).map(d => d.result!)
    exchange.events = [...exchange.events, { sequence: exchange.events.length, at: now, side, ids, results, seed: rng.int(1, 2147483646) }]
    exchange.busyUntil = now + 1800
    next.pendingAttack.rolls = exchange.attackDice.filter(d => d.active && d.result).map(d => d.result!)
  }
  return { ok: true, state: next }
}
