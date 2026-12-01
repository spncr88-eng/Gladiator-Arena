import {
  DEFAULT_BLUE_ABILITY_CONFIG,
  type BlueAbilityConfig,
  type FaceSymbol,
} from '../data'
import type { RolledFace } from './diceRoll'

/**
 * Blue Finesse ability resolution (attacker-side, before defender responds).
 * Instinct / Precision targets / Kick hex collision are hooks — unfinished systems.
 */

export type KickPlan = {
  /** Combined push distance in hexes (capped). */
  pushHexes: number
  /** Stamina removed from target (not multiplied by kick count). */
  staminaLoss: number
  /** Collision damage if movement hits wall/obstacle/gladiator (once). */
  collisionDamage: number
  /** Raw Kick faces that contributed. */
  kickFaces: number
}

export type BlueAbilitySession = {
  rolls: RolledFace[]
  /** Blue ability die indices already consumed. */
  consumedAbilityIndices: number[]
  /** Attacker stamina (Recover can restore up to max). */
  stamina: number
  staminaMax: number
  /** Defensive ability ids disabled by Precision this attack. */
  disabledDefensiveAbilities: string[]
  /** Armor die indices removed by Sand before the armor pool rolls. */
  sandRemovedArmorIndices: number[]
  /** Kick faces already folded into the pending plan. */
  consumedKickCount: number
  pendingKick: KickPlan | null
  config: BlueAbilityConfig
  log: string[]
}

/** Placeholder active defensive reactions Precision can disable. */
export const PLAYTEST_DEFENSIVE_ABILITIES = [
  { id: 'block', label: 'Block' },
  { id: 'heavyBlock', label: 'Heavy Block' },
  { id: 'parry', label: 'Parry' },
] as const

export function isBlueAbilityFace(symbol: FaceSymbol): boolean {
  return (
    symbol === 'recover' ||
    symbol === 'precision' ||
    symbol === 'kick' ||
    symbol === 'sand' ||
    symbol === 'instinct'
  )
}

export function createBlueAbilitySession(
  rolls: RolledFace[],
  stamina: number,
  staminaMax: number,
  config: BlueAbilityConfig = DEFAULT_BLUE_ABILITY_CONFIG,
): BlueAbilitySession {
  return {
    rolls: [...rolls],
    consumedAbilityIndices: [],
    stamina,
    staminaMax,
    disabledDefensiveAbilities: [],
    sandRemovedArmorIndices: [],
    consumedKickCount: 0,
    pendingKick: null,
    config,
    log: [],
  }
}

function canConsume(
  session: BlueAbilitySession,
  sourceIndex: number,
): string | null {
  if (sourceIndex < 0 || sourceIndex >= session.rolls.length) {
    return 'Invalid ability die'
  }
  const used = session.consumedAbilityIndices.filter((i) => i === sourceIndex)
    .length
  if (used >= session.config.maxAbilityConsumptions) {
    return 'This ability was already used'
  }
  return null
}

function markConsumed(
  session: BlueAbilitySession,
  sourceIndex: number,
): BlueAbilitySession {
  return {
    ...session,
    consumedAbilityIndices: [...session.consumedAbilityIndices, sourceIndex],
  }
}

export function applyRecover(
  session: BlueAbilitySession,
  sourceIndex: number,
): { ok: true; session: BlueAbilitySession } | { ok: false; error: string } {
  const err = canConsume(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'recover') {
    return { ok: false, error: 'Source die is not Recover' }
  }
  const gain = session.config.recoverStaminaGain
  const stamina = Math.min(session.staminaMax, session.stamina + gain)
  const gained = stamina - session.stamina
  let next = markConsumed({ ...session, stamina }, sourceIndex)
  next = {
    ...next,
    log: [
      ...next.log,
      gained > 0
        ? `Recover: +${gained} stamina (${stamina}/${session.staminaMax})`
        : `Recover: stamina already full (${session.staminaMax})`,
    ],
  }
  return { ok: true, session: next }
}

export function applyPrecision(
  session: BlueAbilitySession,
  sourceIndex: number,
  defensiveAbilityId: string,
): { ok: true; session: BlueAbilitySession } | { ok: false; error: string } {
  const err = canConsume(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'precision') {
    return { ok: false, error: 'Source die is not Precision' }
  }
  const known = PLAYTEST_DEFENSIVE_ABILITIES.some(
    (a) => a.id === defensiveAbilityId,
  )
  if (!known) {
    return { ok: false, error: 'Unknown defensive ability' }
  }
  if (session.disabledDefensiveAbilities.includes(defensiveAbilityId)) {
    return { ok: false, error: 'That defensive ability is already disabled' }
  }
  let next = markConsumed(
    {
      ...session,
      disabledDefensiveAbilities: [
        ...session.disabledDefensiveAbilities,
        defensiveAbilityId,
      ],
    },
    sourceIndex,
  )
  const label =
    PLAYTEST_DEFENSIVE_ABILITIES.find((a) => a.id === defensiveAbilityId)
      ?.label ?? defensiveAbilityId
  next = {
    ...next,
    log: [
      ...next.log,
      `Precision: disabled ${label} for this attack (stacking undecided)`,
    ],
  }
  return { ok: true, session: next }
}

/**
 * Fold Kick faces into one stronger kick plan.
 * Displacement should resolve after the main attack (caller responsibility).
 */
export function resolveKickPlan(
  kickFaces: number,
  config: BlueAbilityConfig = DEFAULT_BLUE_ABILITY_CONFIG,
): KickPlan {
  const pushHexes = Math.min(Math.max(0, kickFaces), config.maxKickHexes)
  return {
    pushHexes,
    staminaLoss: kickFaces > 0 ? config.kickStaminaLoss : 0,
    collisionDamage: config.collisionDamage,
    kickFaces: Math.max(0, kickFaces),
  }
}

export function applyKick(
  session: BlueAbilitySession,
  sourceIndex: number,
): { ok: true; session: BlueAbilitySession } | { ok: false; error: string } {
  const err = canConsume(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'kick') {
    return { ok: false, error: 'Source die is not Kick' }
  }
  const kickFaces = session.consumedKickCount + 1
  const pendingKick = resolveKickPlan(kickFaces, session.config)
  let next = markConsumed(
    {
      ...session,
      consumedKickCount: kickFaces,
      pendingKick,
    },
    sourceIndex,
  )
  next = {
    ...next,
    log: [
      ...next.log,
      `Kick: plan ${pendingKick.pushHexes} hex push · −${pendingKick.staminaLoss} stamina (after attack; collision hooks pending)`,
    ],
  }
  return { ok: true, session: next }
}

/** Remove one armor die from the defender's pending armor pool (current attack only). */
export function applySand(
  session: BlueAbilitySession,
  sourceIndex: number,
  armorDieIndex: number,
  armorPoolSize: number,
): { ok: true; session: BlueAbilitySession } | { ok: false; error: string } {
  const err = canConsume(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'sand') {
    return { ok: false, error: 'Source die is not Sand' }
  }
  if (armorDieIndex < 0 || armorDieIndex >= armorPoolSize) {
    return { ok: false, error: 'Invalid armor die' }
  }
  if (session.sandRemovedArmorIndices.includes(armorDieIndex)) {
    return { ok: false, error: 'That armor die was already removed' }
  }
  let next = markConsumed(
    {
      ...session,
      sandRemovedArmorIndices: [
        ...session.sandRemovedArmorIndices,
        armorDieIndex,
      ],
    },
    sourceIndex,
  )
  next = {
    ...next,
    log: [
      ...next.log,
      `Sand: removed armor die ${armorDieIndex + 1} from this attack's defense pool`,
    ],
  }
  return { ok: true, session: next }
}

export function applyInstinctPlaceholder(
  session: BlueAbilitySession,
  sourceIndex: number,
):
  | { ok: true; session: BlueAbilitySession; notice: string }
  | { ok: false; error: string } {
  const err = canConsume(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'instinct') {
    return { ok: false, error: 'Source die is not Instinct' }
  }
  const next = markConsumed(session, sourceIndex)
  const notice =
    'Instinct: gladiator ability placeholder — no effect until personal abilities are designed.'
  return {
    ok: true,
    session: { ...next, log: [...next.log, notice] },
    notice,
  }
}

/** Filter an armor pool after Sand removals (indices into the original pool). */
export function filterArmorPoolAfterSand<T>(
  armorDice: readonly T[],
  removedIndices: readonly number[],
): T[] {
  const removed = new Set(removedIndices)
  return armorDice.filter((_, i) => !removed.has(i))
}
