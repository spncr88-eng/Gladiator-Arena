import {
  clampDiceCount,
  tacticTitle,
  tacticValue,
  type GoldDistributionId,
  type HexCoord,
  type RedDistributionId,
  type TeamId,
} from '../data'
import { formatCombatResult, resolveWeaponAttack } from './combat'
import { commitWeaponAttack, rollWeaponAttack, resolveCommittedAttack, finishWeaponAttack } from './weaponAttacks'
import { PERFECT_GUARD } from '../data/perfectGuard'
import { attackResponseUnavailable } from './attackDeclaration'
import { applyCombatFocus, awardCombatFocus } from './focus'
import {
  allDeploymentsConfirmed,
  canConfirmDeployment,
  isDeploymentHex,
  isTeamDeploymentConfirmed,
  seatedTeams,
} from './deployment'
import { hexEquals, inArena } from './hex'
import { readyForPhase } from './phaseFlow'
import {
  formatTacticInitiative,
  teamsInOrder,
  otherTeam,
  resolveTacticInitiative,
} from './initiative'
import { isLegalMove } from './movement'
import {
  canActivate,
  canMove,
  isAttackTarget,
} from './queries'
import type { Rng } from './rng'
import {
  advanceAfterActivation,
  appendLog,
  applyWinnerIfAny,
  beginNextRound,
  concludeActivation,
} from './turn'
import type { DiceTrayEvent, GameState, GladiatorId } from './types'

export type Intent =
  | { type: 'readyForDeployment' | 'readyForInitiation'; team: TeamId }
  | { type: 'commitWeaponAttack'; attackerId: GladiatorId; defenderId: GladiatorId; abilityId: string }
  | { type: 'rollWeaponAttack' | 'resolveCommittedAttack' | 'finishWeaponAttack'; attackId: number }
  | { type: 'select'; id: GladiatorId | null }
  /** Free tabletop placement (TTS-style) onto any empty arena hex. */
  | { type: 'place'; gladiatorId: GladiatorId; to: HexCoord }
  /** Lock a team's gate-edge deployment once their fighters are in zone. */
  | { type: 'confirmDeployment'; team: TeamId }
  | { type: 'lockTactic'; gladiatorId: GladiatorId; tacticId: string }
  | { type: 'revealInitiative' }
  | { type: 'chooseInitiativeOrder'; actFirst: boolean }
  | { type: 'selectActivatingGladiator'; gladiatorId: GladiatorId }
  | { type: 'move'; gladiatorId: GladiatorId; to: HexCoord }
  | { type: 'attack'; attackerId: GladiatorId; defenderId: GladiatorId }
  | { type: 'endActivation' }
  | { type: 'beginNextRound' }
  | { type: 'setRedDistribution'; distribution: RedDistributionId }
  | { type: 'setRedDiceCount'; count: number }
  | { type: 'setBlueDiceCount'; count: number }
  | { type: 'setBlackDiceCount'; count: number }
  | { type: 'setGreenDiceCount'; count: number }
  | { type: 'setWoodDiceCount'; count: number }
  | { type: 'setBronzeDiceCount'; count: number }
  | { type: 'setSilverDiceCount'; count: number }
  | { type: 'setGoldDiceCount'; count: number }
  | { type: 'setGoldDistribution'; distribution: GoldDistributionId }

export type IntentError = {
  ok: false
  error: string
}

export type IntentSuccess = {
  ok: true
  state: GameState
}

export type IntentResult = IntentSuccess | IntentError

function pushDiceEvent(
  state: GameState,
  event: DiceTrayEvent extends infer E
    ? E extends { id: number }
      ? Omit<E, 'id'>
      : never
    : never,
): GameState {
  return {
    ...state,
    diceEvent: { ...event, id: state.nextDiceEventId } as DiceTrayEvent,
    nextDiceEventId: state.nextDiceEventId + 1,
  }
}

export function applyIntent(
  state: GameState,
  intent: Intent,
  rng: Rng,
): IntentResult {
  if (state.pendingAttack && ['attack', 'move', 'place', 'endActivation', 'beginNextRound', 'selectActivatingGladiator'].includes(intent.type)) {
    return { ok: false, error: 'Finish the committed attack first.' }
  }
  switch (intent.type) {
    case 'readyForDeployment':
      return readyForPhase(state, intent.team, 'equipment')
    case 'readyForInitiation':
      return readyForPhase(state, intent.team, 'deployed')
    case 'commitWeaponAttack':
      return commitWeaponAttack(state, intent.attackerId, intent.defenderId, intent.abilityId)
    case 'rollWeaponAttack':
      return rollWeaponAttack(state, intent.attackId, rng)
    case 'resolveCommittedAttack':
      return resolveCommittedAttack(state, intent.attackId, rng)
    case 'finishWeaponAttack':
      return finishWeaponAttack(state, intent.attackId)
    case 'select': {
      if (intent.id === null) {
        return { ok: true, state: { ...state, selectedId: null } }
      }
      const exists = state.gladiators.some((g) => g.id === intent.id)
      if (!exists) {
        return { ok: false, error: 'Unknown gladiator' }
      }
      if (state.selectedId === intent.id) {
        return { ok: true, state: { ...state, selectedId: null } }
      }
      return { ok: true, state: { ...state, selectedId: intent.id } }
    }

    case 'place': {
      if (state.phase === 'matchOver') {
        return { ok: false, error: 'Match is over' }
      }
      const gladiator = state.gladiators.find((g) => g.id === intent.gladiatorId)
      if (!gladiator) {
        return { ok: false, error: 'Unknown gladiator' }
      }
      if (gladiator.defeated) {
        return { ok: false, error: 'Cannot place a defeated gladiator' }
      }
      if (!inArena(intent.to)) {
        return { ok: false, error: 'Hex is outside the arena' }
      }
      if (state.phase === 'deployment') {
        if (isTeamDeploymentConfirmed(state, gladiator.team)) {
          return { ok: false, error: 'Deployment is locked for this team' }
        }
        if (!isDeploymentHex(gladiator.team, intent.to, undefined, seatedTeams(state.gladiators))) {
          return {
            ok: false,
            error: 'Place your gladiator in the highlighted deployment zone',
          }
        }
      }
      if (hexEquals(gladiator.position, intent.to)) {
        return {
          ok: true,
          state: { ...state, selectedId: intent.gladiatorId },
        }
      }
      const occupied = state.gladiators.some(
        (g) =>
          !g.defeated &&
          g.id !== intent.gladiatorId &&
          hexEquals(g.position, intent.to),
      )
      if (occupied) {
        return { ok: false, error: 'Hex is occupied' }
      }
      const gladiators = state.gladiators.map((g) =>
        g.id === intent.gladiatorId
          ? {
              ...g,
              position: { ...intent.to },
              tabletopPosition: undefined,
            }
          : g,
      )
      let next: GameState = {
        ...state,
        gladiators,
        selectedId: intent.gladiatorId,
      }
      next = appendLog(
        next,
        state.phase === 'deployment'
          ? `${gladiator.name} deploys on (${intent.to.q}, ${intent.to.r}). Confirm when ready.`
          : `${gladiator.name} placed on (${intent.to.q}, ${intent.to.r}).`,
      )
      return { ok: true, state: next }
    }

    case 'confirmDeployment': {
      if (!canConfirmDeployment(state, intent.team)) {
        return {
          ok: false,
          error: 'Place every gladiator in your deployment zone first',
        }
      }
      let next: GameState = {
        ...state,
        deploymentConfirmed: [...state.deploymentConfirmed, intent.team],
      }
      next = appendLog(next, `Team ${intent.team} locks deployment.`)
      if (allDeploymentsConfirmed(next)) {
        next = {
          ...next,
          phase: 'deployed',
          phaseReady: [],
          selectedId: null,
        }
        next = appendLog(
          next,
          'Deployment complete — explore the table, then both players press Ready for initiation.',
        )
      }
      return { ok: true, state: next }
    }

    case 'setRedDistribution': {
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: {
              ...state.playtest,
              redDistribution: intent.distribution,
            },
          },
          `Playtest: red die distribution → Option ${intent.distribution}`,
        ),
      }
    }

    case 'setRedDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, redDiceCount: count },
          },
          `Playtest: red dice count → ${count}`,
        ),
      }
    }

    case 'setBlueDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, blueDiceCount: count },
          },
          `Playtest: blue dice count → ${count}`,
        ),
      }
    }

    case 'setBlackDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, blackDiceCount: count },
          },
          `Playtest: black dice count → ${count}`,
        ),
      }
    }

    case 'setGreenDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, greenDiceCount: count },
          },
          `Playtest: green dice count → ${count}`,
        ),
      }
    }

    case 'setWoodDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, woodDiceCount: count },
          },
          `Playtest: wood defense dice → ${count}`,
        ),
      }
    }

    case 'setBronzeDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, bronzeDiceCount: count },
          },
          `Playtest: bronze defense dice → ${count}`,
        ),
      }
    }

    case 'setSilverDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, silverDiceCount: count },
          },
          `Playtest: iron defense dice → ${count}`,
        ),
      }
    }

    case 'setGoldDiceCount': {
      const count = clampDiceCount(intent.count)
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: { ...state.playtest, goldDiceCount: count },
          },
          `Playtest: steel defense dice → ${count}`,
        ),
      }
    }

    case 'setGoldDistribution': {
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            playtest: {
              ...state.playtest,
              goldDistribution: intent.distribution,
            },
          },
          `Playtest: steel table (gold control) → ${intent.distribution}`,
        ),
      }
    }

    case 'lockTactic': {
      if (
        state.phase !== 'chooseTactic' &&
        state.phase !== 'initiative' &&
        state.phase !== 'table'
      ) {
        return { ok: false, error: 'Tactics cannot be locked now' }
      }
      const gladiator = state.gladiators.find((g) => g.id === intent.gladiatorId)
      if (!gladiator || gladiator.defeated) {
        return { ok: false, error: 'That gladiator cannot lock a tactic' }
      }
      const value = tacticValue(intent.tacticId)
      const title = tacticTitle(intent.tacticId)
      if (value === null || !title) return { ok: false, error: 'Unknown tactic' }
      return {
        ok: true,
        state: appendLog(
          {
            ...state,
            gladiators: state.gladiators.map((g) =>
              g.id === gladiator.id
                ? { ...g, tacticId: intent.tacticId, tacticRevealed: false }
                : g,
            ),
          },
          `${gladiator.name} locks ${title} (${value}).`,
        ),
      }
    }

    case 'revealInitiative': {
      if (state.phase !== 'initiative') {
        return { ok: false, error: 'Not in initiative phase' }
      }
      const revealed = resolveTacticInitiative(state, rng)
      if (!revealed.ok) return revealed
      const { rolls, winner } = revealed
      let next: GameState = {
        ...state,
        phase: 'chooseOrder',
        initiativeRolls: rolls,
        initiativeWinner: winner,
        gladiators: state.gladiators.map((g) =>
          g.tacticId ? { ...g, tacticRevealed: true } : g,
        ),
      }
      for (const roll of rolls) {
        const name =
          state.gladiators.find((g) => g.id === roll.gladiatorId)?.name ??
          roll.gladiatorId
        next = appendLog(next, formatTacticInitiative(roll, name))
      }
      next = appendLog(
        next,
        `Team ${winner} wins initiative — choose to act first or second.`,
      )
      return { ok: true, state: next }
    }

    case 'chooseInitiativeOrder': {
      if (state.phase !== 'chooseOrder') {
        return { ok: false, error: 'Not choosing initiative order' }
      }
      if (!state.initiativeWinner) {
        return { ok: false, error: 'No initiative winner' }
      }
      const winner = state.initiativeWinner
      const actingFirst: TeamId = intent.actFirst
        ? winner
        : [otherTeam(winner), ...teamsInOrder(winner).slice(1)].find(team => state.gladiators.some(g => !g.defeated && g.team === team)) ?? winner
      let next: GameState = {
        ...state,
        phase: 'activation',
        actingFirst,
        actingTeam: actingFirst,
        activatedIds: [],
        activeGladiatorId: null,
        hasMoved: false,
        hasAttacked: false,
      }
      next = appendLog(
        next,
        `Team ${winner} chooses to act ${intent.actFirst ? 'first' : 'second'}. Team ${actingFirst} activates first.`,
      )
      return { ok: true, state: next }
    }

    case 'selectActivatingGladiator': {
      if (!canActivate(state, intent.gladiatorId)) {
        return { ok: false, error: 'Cannot activate that gladiator' }
      }
      const g = state.gladiators.find((x) => x.id === intent.gladiatorId)!
      let next: GameState = {
        ...state,
        activeGladiatorId: intent.gladiatorId,
        selectedId: intent.gladiatorId,
        hasMoved: false,
        hasAttacked: false,
      }
      next = appendLog(next, `${g.name} activates.`)
      return { ok: true, state: next }
    }

    case 'move': {
      const gladiator = state.gladiators.find((g) => g.id === intent.gladiatorId)
      if (!gladiator) {
        return { ok: false, error: 'Unknown gladiator' }
      }
      if (!canMove(state, intent.gladiatorId)) {
        return { ok: false, error: 'Not allowed to move now' }
      }
      if (!isLegalMove(state, intent.gladiatorId, intent.to)) {
        return { ok: false, error: 'Illegal move' }
      }
      if (hexEquals(gladiator.position, intent.to)) {
        return { ok: false, error: 'Already there' }
      }

      const gladiators = state.gladiators.map((g) =>
        g.id === intent.gladiatorId
          ? { ...g, position: { ...intent.to } }
          : g,
      )
      let next: GameState = {
        ...state,
        gladiators,
        selectedId: intent.gladiatorId,
        hasMoved: true,
      }
      next = appendLog(
        next,
        `${gladiator.name} moves to (${intent.to.q}, ${intent.to.r}).`,
      )
      return { ok: true, state: concludeActivation(next) }
    }

    case 'attack': {
      const attacker = state.gladiators.find((g) => g.id === intent.attackerId)
      const defender = state.gladiators.find((g) => g.id === intent.defenderId)
      if (!attacker || !defender) {
        return { ok: false, error: 'Unknown gladiator' }
      }
      if (!isAttackTarget(state, intent.attackerId, intent.defenderId)) {
        return { ok: false, error: 'Illegal attack target' }
      }
      const responseError = attackResponseUnavailable(state, intent.attackerId, intent.defenderId)
      if (responseError) return { ok: false, error: responseError }

      const result = resolveWeaponAttack(
        attacker,
        defender,
        state.playtest,
        rng,
      )

      // The legacy instant path has reveal and resolution in the same transaction.
      const revealed = result.perfectGuard ? applyCombatFocus(state, state.nextDiceEventId, 'reveal', [
        { gladiatorId: defender.id, reason: 'ability-cost', abilityId: PERFECT_GUARD.id, amount: -PERFECT_GUARD.focusCost },
      ]) : state
      const focused = awardCombatFocus(revealed, state.nextDiceEventId, attacker.id, defender.id)
      result.focusChanges = [
        ...(result.perfectGuard ? revealed.focusEvent!.changes : []),
        ...focused.focusEvent!.changes,
      ]
      const gladiators = focused.gladiators.map((g) => {
        if (g.id !== defender.id) return g
        return {
          ...g,
          health: result.defenderHealthAfter,
          defeated: result.defeated,
          ...(result.perfectGuard ? { perfectGuard: false } : {}),
        }
      })

      let next: GameState = {
        ...focused,
        gladiators,
        hasAttacked: true,
        lastCombat: result,
        attackDeclaration: null,
        selectedId: intent.attackerId,
      }

      const redRolls = result.rolls.filter((r) => r.color === 'red')
      const blueRolls = result.rolls.filter((r) => r.color === 'blue')
      const groups: {
        label: string
        color: 'red' | 'blue'
        symbols: typeof result.rolls[number]['symbol'][]
        damages: number[]
      }[] = []
      if (redRolls.length) {
        groups.push({
          label: `${attacker.name} · Power`,
          color: 'red',
          symbols: redRolls.map((r) => r.symbol),
          damages: redRolls.map((r) => r.damage),
        })
      }
      if (blueRolls.length) {
        groups.push({
          label: `${attacker.name} · Finesse`,
          color: 'blue',
          symbols: blueRolls.map((r) => r.symbol),
          damages: blueRolls.map((r) => r.damage),
        })
      }
      next = pushDiceEvent(next, {
        kind: 'combat',
        focusChanges: result.focusChanges,
        totalDamage: result.totalDamage,
        criticals: result.criticals,
        precision: result.precision,
        poise: result.poise,
        groups,
      })

      for (const line of formatCombatResult(result)) {
        next = appendLog(next, line)
      }

      next = applyWinnerIfAny(next)
      return { ok: true, state: concludeActivation(next) }
    }

    case 'endActivation': {
      if (state.phase !== 'activation' || !state.activeGladiatorId) {
        return { ok: false, error: 'No active gladiator' }
      }
      const id = state.activeGladiatorId
      const g = state.gladiators.find((x) => x.id === id)
      let next: GameState = {
        ...state,
        activatedIds: state.activatedIds.includes(id)
          ? state.activatedIds
          : [...state.activatedIds, id],
      }
      next = appendLog(next, `${g?.name ?? id} ends activation.`)
      next = advanceAfterActivation(next)
      return { ok: true, state: next }
    }

    case 'beginNextRound': {
      if (state.phase !== 'betweenRound') {
        return { ok: false, error: 'Not between rounds' }
      }
      return { ok: true, state: beginNextRound(state) }
    }

    default: {
      const _exhaustive: never = intent
      return {
        ok: false,
        error: `Unhandled intent: ${JSON.stringify(_exhaustive)}`,
      }
    }
  }
}
