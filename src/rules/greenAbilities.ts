import {
  DEFAULT_GREEN_ABILITY_CONFIG,
  WILD_CHOICES,
  type FaceSymbol,
  type GreenAbilityConfig,
  type OffensiveDieColor,
  type PlaytestSettings,
} from '../data'
import { rollCustomDie, type RolledFace } from './diceRoll'
import type { Rng } from './rng'

/**
 * Green Weapon Mastery ability resolution (attacker-side, before defender responds).
 *
 * Lock protects an attack result from:
 * - defender-forced rerolls
 * - cancel via Block / Heavy Block / Parry / other active defensive reactions
 * Armor may still absorb damage produced by a locked die.
 */
export type AbilitySession = {
  rolls: RolledFace[]
  /**
   * Die indices whose results are locked:
   * cannot be forcibly rerolled or canceled by active defenses.
   * Armor absorption still applies.
   */
  lockedIndices: number[]
  /** How many times each die index has been voluntarily rerolled. */
  voluntaryRerollCounts: number[]
  /** Green ability die indices already consumed. */
  consumedAbilityIndices: number[]
  /** Commit activations used this attack. */
  commitCount: number
  /** Playtest stamina remaining for Commit. */
  stamina: number
  config: GreenAbilityConfig
  log: string[]
}

export function createAbilitySession(
  rolls: RolledFace[],
  stamina: number,
  config: GreenAbilityConfig = DEFAULT_GREEN_ABILITY_CONFIG,
): AbilitySession {
  return {
    rolls: [...rolls],
    lockedIndices: [],
    voluntaryRerollCounts: rolls.map(() => 0),
    consumedAbilityIndices: [],
    commitCount: 0,
    stamina,
    config,
    log: [],
  }
}

function canConsumeAbility(session: AbilitySession, sourceIndex: number): string | null {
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

function markConsumed(session: AbilitySession, sourceIndex: number): AbilitySession {
  return {
    ...session,
    consumedAbilityIndices: [...session.consumedAbilityIndices, sourceIndex],
  }
}

/** Effective face for ability targeting (Wild converted faces keep their symbol). */
export function isGreenAbilityFace(symbol: FaceSymbol): boolean {
  return (
    symbol === 'reroll' ||
    symbol === 'lock' ||
    symbol === 'commit' ||
    symbol === 'special' ||
    symbol === 'wild'
  )
}

export function applyReroll(
  session: AbilitySession,
  sourceIndex: number,
  targetIndex: number,
  settings: PlaytestSettings,
  rng: Rng,
): { ok: true; session: AbilitySession } | { ok: false; error: string } {
  const err = canConsumeAbility(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'reroll') {
    return { ok: false, error: 'Source die is not a Reroll' }
  }
  if (targetIndex === sourceIndex) {
    return { ok: false, error: 'Reroll must target another die' }
  }
  if (targetIndex < 0 || targetIndex >= session.rolls.length) {
    return { ok: false, error: 'Invalid target die' }
  }
  if (session.lockedIndices.includes(targetIndex)) {
    return { ok: false, error: 'Target die is locked' }
  }
  const prior = session.voluntaryRerollCounts[targetIndex] ?? 0
  if (prior >= session.config.maxVoluntaryRerollsPerDie) {
    return { ok: false, error: 'Target die already used its voluntary reroll' }
  }

  const target = session.rolls[targetIndex]!
  const nextRoll = rollCustomDie(target.color, settings, rng)
  const rolls = session.rolls.map((r, i) => (i === targetIndex ? nextRoll : r))
  const voluntaryRerollCounts = session.voluntaryRerollCounts.map((c, i) =>
    i === targetIndex ? c + 1 : c,
  )
  let next = markConsumed(
    { ...session, rolls, voluntaryRerollCounts },
    sourceIndex,
  )
  next = {
    ...next,
    log: [
      ...next.log,
      `Reroll: die ${targetIndex + 1} (${target.color}/${target.symbol}) → ${nextRoll.symbol}`,
    ],
  }
  return { ok: true, session: next }
}

export function applyLock(
  session: AbilitySession,
  sourceIndex: number,
  targetIndex: number,
): { ok: true; session: AbilitySession } | { ok: false; error: string } {
  const err = canConsumeAbility(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'lock') {
    return { ok: false, error: 'Source die is not a Lock' }
  }
  if (targetIndex === sourceIndex) {
    return { ok: false, error: 'Lock must target another die' }
  }
  if (targetIndex < 0 || targetIndex >= session.rolls.length) {
    return { ok: false, error: 'Invalid target die' }
  }
  if (session.lockedIndices.includes(targetIndex)) {
    return { ok: false, error: 'Target die is already locked' }
  }

  let next = markConsumed(
    {
      ...session,
      lockedIndices: [...session.lockedIndices, targetIndex],
    },
    sourceIndex,
  )
  const target = session.rolls[targetIndex]!
  next = {
    ...next,
    log: [
      ...next.log,
      `Lock: die ${targetIndex + 1} (${target.color}/${target.symbol}) protected from cancel / forced reroll (armor may still absorb)`,
    ],
  }
  return { ok: true, session: next }
}

export function applyCommit(
  session: AbilitySession,
  sourceIndex: number,
  color: OffensiveDieColor,
  settings: PlaytestSettings,
  rng: Rng,
): { ok: true; session: AbilitySession } | { ok: false; error: string } {
  const err = canConsumeAbility(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'commit') {
    return { ok: false, error: 'Source die is not a Commit' }
  }
  if (session.commitCount >= session.config.maxCommitPerAttack) {
    return { ok: false, error: 'Commit already used this attack' }
  }
  const cost = session.config.commitStaminaCost
  if (session.stamina < cost) {
    return { ok: false, error: `Need ${cost} stamina to Commit` }
  }

  const bonus = rollCustomDie(color, settings, rng)
  let next = markConsumed(
    {
      ...session,
      rolls: [...session.rolls, bonus],
      voluntaryRerollCounts: [...session.voluntaryRerollCounts, 0],
      stamina: session.stamina - cost,
      commitCount: session.commitCount + 1,
    },
    sourceIndex,
  )
  next = {
    ...next,
    log: [
      ...next.log,
      `Commit: spent ${cost} stamina · added ${color}/${bonus.symbol}`,
    ],
  }
  return { ok: true, session: next }
}

export function applyWild(
  session: AbilitySession,
  sourceIndex: number,
  choice: FaceSymbol,
): { ok: true; session: AbilitySession } | { ok: false; error: string } {
  if (sourceIndex < 0 || sourceIndex >= session.rolls.length) {
    return { ok: false, error: 'Invalid Wild die' }
  }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'wild') {
    return { ok: false, error: 'Source die is not a Wild' }
  }
  if (!WILD_CHOICES.includes(choice)) {
    return { ok: false, error: 'Wild cannot become that face' }
  }
  // Converting Wild does not consume the ability yet — the chosen face can then be used.
  const rolls = session.rolls.map((r, i) =>
    i === sourceIndex ? { ...r, symbol: choice, damage: 0 } : r,
  )
  return {
    ok: true,
    session: {
      ...session,
      rolls,
      log: [...session.log, `Wild → ${choice}`],
    },
  }
}

export function applySpecialPlaceholder(
  session: AbilitySession,
  sourceIndex: number,
): { ok: true; session: AbilitySession; notice: string } | { ok: false; error: string } {
  const err = canConsumeAbility(session, sourceIndex)
  if (err) return { ok: false, error: err }
  const source = session.rolls[sourceIndex]!
  if (source.symbol !== 'special') {
    return { ok: false, error: 'Source die is not a Special' }
  }
  const next = markConsumed(session, sourceIndex)
  const notice =
    'Special: weapon ability placeholder — no effect until weapon abilities are designed.'
  return {
    ok: true,
    session: { ...next, log: [...next.log, notice] },
    notice,
  }
}
