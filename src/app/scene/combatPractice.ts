import type { TeamId } from '../../data'
import type { HexCoord } from '../../data'
import { hexDistance, hexEquals, isLegalMove, type GameState } from '../../rules'
import { weaponTargets } from '../../rules/weaponTargeting'
import { appendLog } from '../../rules/turn'
import { createMovementSandboxState } from './movementSandbox'
import { FOCUS_CONFIG } from '../../data/focus'
import type { TableSheets } from './tableCharacterSheets'
import { resetAttackResources } from '../weaponAttackAdapter'

const practiceGear = [
  { weapon: 'war-hammer', offhand: '' },
  { weapon: 'gladius', offhand: 'shield' },
] as const

/** Follow the player hotkeys even when the selected teams aren't A and B. */
export function combatPracticeSheets(saved: TableSheets, game: GameState): TableSheets {
  const sheets = resetAttackResources(saved, FOCUS_CONFIG.playtestStart)
  practiceGear.forEach((gear, index) => {
    const team = game.gladiators[index]?.team
    if (!team || !(team in sheets)) return
    const player = team as keyof TableSheets
    sheets[player] = { ...sheets[player], ...gear, populated: true }
  })
  return sheets
}

export function isCombatPractice(state: GameState): boolean {
  return state.playtest.combatPractice === true
}

export function createCombatPracticeState(
  playtest?: GameState['playtest'],
  playerCount?: number,
  teams?: readonly TeamId[],
): GameState {
  const sandbox = createMovementSandboxState(playtest, playerCount, teams)
  return {
    ...sandbox,
    gladiators: sandbox.gladiators.map((g, index) => {
      const gear = practiceGear[index]
      return { ...g, focus: FOCUS_CONFIG.playtestStart,
        ...(gear && { weaponId: gear.weapon, offhandWeaponId: gear.offhand || null }) }
    }),
    hasAttacked: false,
    playtest: { ...sandbox.playtest, freeMovement: true, combatPractice: true },
    log: [
      {
        id: 0,
        text: 'Combat — move a gladiator, then left-click an enemy in range to attack.',
      },
    ],
    nextLogId: 1,
  }
}

/** Choose who walks next. Attacks stay available. */
export function selectCombatGladiator(state: GameState, id: string): GameState {
  if (state.pendingAttack) return state
  if (!isCombatPractice(state)) return state
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || gladiator.defeated) return state
  if (state.activeGladiatorId === id && state.selectedId === id) return state
  return {
    ...state,
    phase: 'activation',
    activeGladiatorId: id,
    selectedId: id,
    hasMoved: state.activeGladiatorId === id && state.hasMoved,
    hasAttacked: false,
  }
}

/** Step onto a lit hex and leave that gladiator free to move or attack. */
export function moveInCombat(state: GameState, id: string, to: HexCoord): GameState {
  if (state.pendingAttack) return state
  if (!isCombatPractice(state) || state.activeGladiatorId !== id) return state
  const gladiator = state.gladiators.find((g) => g.id === id)
  if (!gladiator || gladiator.defeated) return state
  if (hexEquals(gladiator.position, to) || !isLegalMove(state, id, to)) return state
  const gladiators = state.gladiators.map((g) =>
    g.id === id ? { ...g, position: { ...to }, tabletopPosition: undefined } : g,
  )
  return appendLog(
    {
      ...state,
      gladiators,
      selectedId: id,
      activeGladiatorId: id,
      hasMoved: true,
      hasAttacked: false,
    },
    `${gladiator.name} moves to (${to.q}, ${to.r}).`,
  )
}

/** Two living gladiators share a side, so combat stops offering walks. */
export function gladiatorsAreAdjacent(state: GameState): boolean {
  const living = state.gladiators.filter((g) => !g.defeated)
  for (let i = 0; i < living.length; i += 1) {
    for (let j = i + 1; j < living.length; j += 1) {
      if (hexDistance(living[i]!.position, living[j]!.position) === 1) return true
    }
  }
  return false
}

export function combatAttackTargets(state: GameState) {
  if (!isCombatPractice(state) || !state.activeGladiatorId) return []
  return weaponTargets(state, state.activeGladiatorId)
}
