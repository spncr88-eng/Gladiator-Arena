import {
  ARENA_CONFIG,
  DEFAULT_PLAYTEST,
  GLADIATOR_DEFS,
  HEALTH_DEFAULTS,
  STAMINA_CONFIG,
  type TeamId,
} from '../data'
import { legalDeploymentHexes } from './deployment'
import { FOCUS_CONFIG } from '../data/focus'
import { applyIntent } from './intents'
import { createRng, type Rng } from './rng'
import type { GameState, GladiatorId, GladiatorState } from './types'

const DEFAULT_SEED = 42

/** How many fighters a fresh table seats. The menu allows 2 through the full roster. */
export function clampPlayerCount(count?: number): number {
  const max = GLADIATOR_DEFS.length
  if (count == null || !Number.isInteger(count)) return max
  return Math.min(max, Math.max(2, count))
}

/** Roster defs for a count and/or an explicit color list (roster order). */
export function rosterForMatch(
  playerCount?: number,
  teams?: readonly TeamId[],
): (typeof GLADIATOR_DEFS)[number][] {
  if (teams && teams.length > 0) {
    const wanted = new Set(teams)
    const defs = GLADIATOR_DEFS.filter((def) => wanted.has(def.team))
    if (defs.length >= 2) return [...defs]
  }
  return GLADIATOR_DEFS.slice(0, clampPlayerCount(playerCount))
}

/** Create initial match state from data defs (free tabletop placement). */
export function createInitialState(
  playerCount?: number,
  teams?: readonly TeamId[],
): GameState {
  const roster = rosterForMatch(playerCount, teams)
  const gladiators: GladiatorState[] = roster.map((def) => {
    const spawn = ARENA_CONFIG.spawns[def.id as keyof typeof ARENA_CONFIG.spawns]
    if (!spawn) {
      throw new Error(`Missing spawn for gladiator ${def.id}`)
    }
    return {
      id: def.id,
      name: def.name,
      team: def.team,
      accent: def.accent,
      position: { ...spawn },
      red: def.red,
      black: def.black,
      blue: def.blue,
      stamina: STAMINA_CONFIG.matchStart,
      staminaMax: STAMINA_CONFIG.startingMax,
      health: HEALTH_DEFAULTS.start,
      healthMax: HEALTH_DEFAULTS.max,
      weaponId: def.weaponId,
      focus: FOCUS_CONFIG.matchStart,
      focusMax: FOCUS_CONFIG.maximum,
      tacticId: null,
      tacticRevealed: false,
      defeated: false,
    }
  })

  return {
    gladiators,
    selectedId: null,
    phase: 'table',
    deploymentConfirmed: [],
    round: 1,
    initiativeRolls: null,
    initiativeWinner: null,
    actingFirst: null,
    actingTeam: null,
    activatedIds: [],
    activeGladiatorId: null,
    hasMoved: false,
    hasAttacked: false,
    lastCombat: null,
    winner: null,
    playtest: { ...DEFAULT_PLAYTEST },
    diceEvent: null,
    nextDiceEventId: 1,
    log: [
      {
        id: 0,
        text: 'Tabletop mode — drag miniatures onto any empty hex. Use the dice box to roll.',
      },
    ],
    nextLogId: 1,
  }
}

/** Start a fresh pre-combat deployment (test control / match start). */
export function createDeploymentState(
  playtest?: GameState['playtest'],
  playerCount?: number,
  teams?: readonly TeamId[],
): GameState {
  const base = createInitialState(playerCount, teams)
  return {
    ...base,
    phase: 'deployment',
    deploymentConfirmed: [],
    playtest: playtest ? { ...playtest } : base.playtest,
    log: [
      {
        id: 0,
        text: 'Deployment — place your gladiator on a highlighted hex in front of your gate, then confirm ready.',
      },
    ],
    nextLogId: 1,
  }
}

/**
 * Jump straight to initiation / choose-tactic with fighters already on gate hexes.
 * Used by the phase test menu so lock-in has a valid “in front” drop.
 */
export function createChooseTacticState(
  playtest?: GameState['playtest'],
  playerCount?: number,
  teams?: readonly TeamId[],
): GameState {
  const rng = createMatchRng()
  let state = createDeploymentState(playtest, playerCount, teams)
  for (const g of state.gladiators.filter((fighter) => !fighter.defeated)) {
    const hexes = legalDeploymentHexes(state, g.id)
    const pick =
      hexes.find((h) => h.r === 0) ?? hexes[Math.floor(hexes.length / 2)]
    if (!pick) continue
    const result = applyIntent(
      state,
      { type: 'place', gladiatorId: g.id, to: pick },
      rng,
    )
    if (result.ok) state = result.state
  }
  const confirmed = [
    ...new Set(state.gladiators.filter((g) => !g.defeated).map((g) => g.team)),
  ]
  return {
    ...state,
    phase: 'chooseTactic',
    deploymentConfirmed: confirmed,
    selectedId: null,
    log: [
      {
        id: 0,
        text: 'Choose tactic — pick an initiation card and lock it face down in front of your gladiator.',
      },
    ],
    nextLogId: 1,
  }
}

export function createMatchRng(seed = DEFAULT_SEED): Rng {
  return createRng(seed)
}

export function selectGladiator(
  state: GameState,
  id: GladiatorId | null,
  rng: Rng = createMatchRng(),
): GameState {
  const result = applyIntent(state, { type: 'select', id }, rng)
  return result.ok ? result.state : state
}

export function getSelectedGladiator(
  state: GameState,
): GladiatorState | null {
  if (!state.selectedId) return null
  return state.gladiators.find((g) => g.id === state.selectedId) ?? null
}
