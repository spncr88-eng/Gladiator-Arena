import { facesForColor, type DieColor, type PlaytestSettings } from '../../../data'
import { PERFECT_GUARD } from '../../../data/perfectGuard'
import { weaponAttackDefinition } from '../../../data/weaponAttacks'
import type { GameState, GladiatorState } from '../../../rules'
import { equippedAttackPool } from '../../../rules/weaponAttacks'

export type PanelDicePool = readonly { color: DieColor; count: number }[]
export type CombatPanelStatus = { id: string; label: string; description: string }

/** Descriptive face totals only. Never used by combat resolution. */
export function diceRating(pool: PanelDicePool, kind: 'attack' | 'armor', settings: PlaytestSettings): number {
  return pool.reduce((total, die) => total + die.count * facesForColor(die.color, settings.redDistribution, settings.goldDistribution)
    .reduce((sum, face) => sum + (kind === 'attack' ? face.damage : face.protection ?? 0), 0), 0)
}

export function combatPanelPair(state: GameState) {
  // Pending attack survives selection changes, rolls, damage and the return animation.
  const pair = state.pendingAttack ?? state.attackDeclaration
  if (!pair) return null
  const attacker = state.gladiators.find(g => g.id === pair.attackerId)
  const defender = state.gladiators.find(g => g.id === pair.defenderId)
  return attacker && defender ? { attacker, defender } : null
}

export function combatPanelStatuses(state: GameState, fighter: GladiatorState): CombatPanelStatus[] {
  const statuses: CombatPanelStatus[] = []
  // A pre-reveal guard choice is private. Show it only once the attack is revealed.
  if (fighter.perfectGuard && state.pendingAttack) statuses.push({ id: 'perfect-guard', label: PERFECT_GUARD.name, description: PERFECT_GUARD.description })
  const pending = state.pendingAttack
  const ability = pending && !pending.resolved ? weaponAttackDefinition(pending.abilityId) : null
  if (pending?.defenderId === fighter.id && ability?.preventsReactions) {
    statuses.push({ id: 'no-reactions', label: 'Reactions prevented', description: `${ability.name} prevents this gladiator from performing reactions during this attack.` })
  }
  if (fighter.defeated) statuses.push({ id: 'defeated', label: 'Defeated', description: 'This gladiator has been defeated.' })
  return statuses
}

export function combatPanelPools(fighter: GladiatorState) {
  return { attack: equippedAttackPool(fighter), armor: fighter.armorPool ?? [] }
}
