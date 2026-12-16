import { WEAPON_DEFS, type HexCoord } from '../data'
import { BASIC_WEAPON_ATTACK, WEAPON_ATTACKS, type WeaponAttackDefinition } from '../data/weaponAttacks'
import { hexDistance } from './hex'
import { canAttack } from './queries'
import type { GameState, GladiatorState } from './types'

export function compatibleAttack(attacker: GladiatorState, attack: WeaponAttackDefinition): boolean {
  if (attack.grantToAll) return true
  const weapon = WEAPON_DEFS[attacker.weaponId]
  const offhand = weapon?.hands === 1 ? WEAPON_DEFS[attacker.offhandWeaponId ?? ''] : undefined
  return !!weapon && (attack.compatibleWeaponTypes === 'any' || attack.compatibleWeaponTypes.includes(weapon.type ?? '') ||
    attack.compatibleWeaponTypes.includes(offhand?.type ?? ''))
}

export function availableWeaponAttacks(attacker: GladiatorState): readonly WeaponAttackDefinition[] {
  const attacks = WEAPON_ATTACKS.filter(attack => compatibleAttack(attacker, attack))
  if (WEAPON_DEFS[attacker.weaponId] && !attacks.some(attack => attack.dice === 'equipped-weapons')) {
    attacks.unshift(BASIC_WEAPON_ATTACK)
  }
  return attacks
}

export function inAttackRange(from: HexCoord, to: HexCoord, attack: WeaponAttackDefinition) {
  const distance = hexDistance(from, to)
  if (distance < 1 || distance > attack.range) return false
  return attack.targeting.count !== 'line' || from.q === to.q || from.r === to.r || from.q + from.r === to.q + to.r
}

export function weaponTargets(state: GameState, attackerId: string, previewFrom?: HexCoord) {
  const attacker = state.gladiators.find(g => g.id === attackerId)
  if (!attacker || attacker.defeated || !canAttack(state, attackerId)) return []
  const attacks = availableWeaponAttacks(attacker)
  return state.gladiators.filter(g => !g.defeated && g.team !== attacker.team &&
    attacks.some(attack => inAttackRange(previewFrom ?? attacker.position, g.position, attack)))
}

export function attackDefenders(state: GameState, attacker: GladiatorState, target: GladiatorState, attack: WeaponAttackDefinition) {
  if (attack.targeting.count !== 'line') return [target]
  const from = attacker.position
  const directionQ = Math.sign(target.position.q - from.q)
  const directionR = Math.sign(target.position.r - from.r)
  const others = state.gladiators.filter(g => g.id !== target.id && !g.defeated && g.team !== attacker.team &&
    inAttackRange(from, g.position, attack) && Math.sign(g.position.q - from.q) === directionQ && Math.sign(g.position.r - from.r) === directionR)
  return [target, ...others]
}
