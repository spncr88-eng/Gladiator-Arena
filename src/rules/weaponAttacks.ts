import { WEAPON_DEFS, type DicePoolEntry } from '../data'
import { weaponAttackDefinition, type WeaponAttackDefinition } from '../data/weaponAttacks'
import { formatCombatResult, resolveAttackRolls } from './combat'
import { rollDicePool } from './diceRoll'
import { attackDefenders, compatibleAttack, inAttackRange } from './weaponTargeting'
export { availableWeaponAttacks, compatibleAttack } from './weaponTargeting'
import type { IntentResult } from './intents'
import { canAttack } from './queries'
import type { Rng } from './rng'
import { appendLog, applyWinnerIfAny, concludeActivation } from './turn'
import type { GameState, GladiatorState } from './types'
import { PERFECT_GUARD } from '../data/perfectGuard'
import { attackResponseUnavailable } from './attackDeclaration'
import { FOCUS_CONFIG } from '../data/focus'
import { applyCombatFocus, awardCombatFocus } from './focus'

export const DEFAULT_FOCUS_MAX = FOCUS_CONFIG.maximum
export function equippedAttackPool(attacker: GladiatorState): DicePoolEntry[] {
  const main = WEAPON_DEFS[attacker.weaponId]
  const offhand = main?.hands === 1 ? WEAPON_DEFS[attacker.offhandWeaponId ?? ''] : undefined
  return [...(main?.dice ?? []), ...(offhand?.offhandDice ?? [])].map(entry => ({ ...entry }))
}
export function abilityAttackPool(attacker: GladiatorState, attack: WeaponAttackDefinition) {
  return attack.dice === 'equipped-weapons' ? equippedAttackPool(attacker) : attack.dice.map(entry => ({ ...entry }))
}
/** Explicit ability bonus, in addition to the universal attacking award. */
export function attackFocusGain(attacker: GladiatorState, attack: WeaponAttackDefinition): number {
  const gain = attack.effects.reduce((total, effect) => total + effect.amount, 0)
  const dual = attack.dualWield
  return dual && WEAPON_DEFS[attacker.weaponId]?.type === dual.weaponType &&
    WEAPON_DEFS[attacker.offhandWeaponId ?? '']?.type === dual.weaponType ? dual.focusGain : gain
}
/** One validation path for hover explanations and authoritative intent execution. */
export function weaponAttackUnavailable(state: GameState, attackerId: string, defenderId: string, abilityId: string, choosing = false): string | null {
  if (state.pendingAttack) return 'An attack is already in progress.'
  const attack = weaponAttackDefinition(abilityId)
  if (!attack) return 'Unknown attack.'
  const attacker = state.gladiators.find(g => g.id === attackerId)
  const defender = state.gladiators.find(g => g.id === defenderId)
  if (!attacker || attacker.defeated || !canAttack(state, attackerId)) return 'This gladiator cannot attack now.'
  if (!defender || defender.defeated || defender.team === attacker.team || defender.id === attackerId) return 'Choose a living enemy.'
  if (!compatibleAttack(attacker, attack)) return 'Requires a compatible equipped weapon.'
  if (attack.beforeMovementOnly && state.hasMoved) return 'You have already moved.'
  if (!inAttackRange(attacker.position, defender.position, attack)) return attack.targeting.count === 'line'
    ? `Choose an enemy in a straight line up to ${attack.range} hexes away.` : `Target must be within ${attack.range} hex.`
  if (attack.masteryRequirements.some(id => !attacker.masteries?.includes(id))) return 'Required weapon mastery is missing.'
  if (attacker.stamina < attack.staminaCost) return `Requires ${attack.staminaCost} Stamina; ${attacker.stamina} available.`
  if (choosing && state.attackDeclaration?.attackChoice) return 'Attack selected. Waiting for opponent.'
  const responseState = choosing ? { ...state, attackDeclaration: state.attackDeclaration
    ? { ...state.attackDeclaration, defenderReady: true }
    : { id: 0, attackerId, defenderId, defenderReady: true } } : state
  const responseError = attackResponseUnavailable(responseState, attackerId, defenderId)
  if (responseError) return responseError
  return null
}
export function commitWeaponAttack(state: GameState, attackerId: string, defenderId: string, abilityId: string): IntentResult {
  const error = weaponAttackUnavailable(state, attackerId, defenderId, abilityId)
  if (error) return { ok: false, error }
  const attack = weaponAttackDefinition(abilityId)!
  const attacker = state.gladiators.find(g => g.id === attackerId)!
  const defender = state.gladiators.find(g => g.id === defenderId)!
  const defenders = attackDefenders(state, attacker, defender, attack)
  const guards = defenders.filter(g => g.perfectGuard)
  if (guards.some(g => (g.focus ?? 0) < PERFECT_GUARD.focusCost)) return { ok: false, error: 'The defender’s reserved Focus is no longer available.' }
  const revealed = guards.length ? applyCombatFocus(state, state.nextDiceEventId, 'reveal', guards.map(g => ({
    gladiatorId: g.id, reason: 'ability-cost', abilityId: PERFECT_GUARD.id, amount: -PERFECT_GUARD.focusCost,
  }))) : state
  let next = appendLog({
    ...revealed, hasAttacked: true, attackDeclaration: null,
    pendingAttack: { id: state.nextDiceEventId, attackerId, defenderId, abilityId, pool: abilityAttackPool(attacker, attack),
      ...(defenders.length > 1 && { additionalDefenderIds: defenders.slice(1).map(g => g.id) }) },
    nextDiceEventId: state.nextDiceEventId + 1,
  }, `${attacker.name} reveals ${attack.name}.`)
  for (const guard of guards) next = appendLog(next, `${guard.name} reveals Perfect Guard and spends ${PERFECT_GUARD.focusCost} Focus.`)
  return { ok: true, state: next }
}
export function rollWeaponAttack(state: GameState, attackId: number, rng: Rng): IntentResult {
  const attack = state.pendingAttack
  if (!attack || attack.id !== attackId || attack.rolls) return { ok: false, error: 'This attack cannot roll again.' }
  return { ok: true, state: { ...state, pendingAttack: { ...attack, rolls: rollDicePool(attack.pool, state.playtest, rng) } } }
}
export function resolveCommittedAttack(state: GameState, attackId: number, rng: Rng): IntentResult {
  const attack = state.pendingAttack
  if (!attack || attack.id !== attackId || !attack.rolls || attack.resolved || (attack.exchange && attack.exchange.stage !== 'returning')) return { ok: false, error: 'This attack is not awaiting resolution.' }
  const attacker = state.gladiators.find(g => g.id === attack.attackerId)!
  const ability = weaponAttackDefinition(attack.abilityId)!
  const defenderIds = [attack.defenderId, ...(attack.additionalDefenderIds ?? [])]
  const rolls = attack.rolls
  const results = defenderIds.map(id => {
    const defender = state.gladiators.find(g => g.id === id)!
    const armor = id === attack.defenderId && attack.exchange
      ? attack.exchange.armorDice.filter(die => die.active && die.result).map(die => die.result!)
      : rollDicePool(defender.armorPool ?? [], state.playtest, rng)
    const hit = resolveAttackRolls(attacker, defender, rolls, armor)
    return { ...hit, abilityId: ability.id, abilityName: ability.name, weaponName: ability.weaponLabel ?? hit.weaponName }
  })
  const focused = awardCombatFocus(state, attack.id, attacker.id, defenderIds, attackFocusGain(attacker, ability), ability.id)
  const result = { ...results[0], focusChanges: focused.focusEvent!.changes }
  const totalDamage = results.reduce((total, hit) => total + hit.totalDamage, 0)
  let next: GameState = { ...focused, pendingAttack: { ...attack, resolved: true,
      ...(results.length > 1 && { additionalResults: results.slice(1) }) }, lastCombat: result,
    gladiators: focused.gladiators.map(g => {
      if (g.id === attacker.id) return { ...g, stamina: g.stamina - ability.staminaCost }
      const hit = results.find(entry => entry.defenderId === g.id)
      return hit ? { ...g, health: hit.defenderHealthAfter, defeated: hit.defeated, ...(hit.perfectGuard ? { perfectGuard: false } : {}) } : g
    }),
    diceEvent: { id: attack.id, kind: 'combat', focusChanges: result.focusChanges, totalDamage, criticals: result.criticals, precision: result.precision, poise: result.poise,
      groups: [...new Set(result.rolls.map(roll => roll.color))].map(color => ({ label: `${attacker.name} · ${color}`, color,
        symbols: result.rolls.filter(roll => roll.color === color).map(roll => roll.symbol),
        damages: result.rolls.filter(roll => roll.color === color).map(roll => roll.damage) })) },
  }
  for (const hit of results) for (const line of formatCombatResult(hit)) next = appendLog(next, line)
  return { ok: true, state: next }
}
export function finishWeaponAttack(state: GameState, attackId: number): IntentResult {
  if (!state.pendingAttack || state.pendingAttack.id !== attackId || !state.pendingAttack.resolved) return { ok: false, error: 'Roll and resolve the committed attack first.' }
  const next = applyWinnerIfAny({ ...state, pendingAttack: null })
  return { ok: true, state: state.playtest.combatPractice ? { ...next, hasMoved: false, hasAttacked: false } : concludeActivation(next) }
}
