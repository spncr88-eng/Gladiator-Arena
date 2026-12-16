import type { TeamId } from '../data'
import type { GameState } from './types'
import type { IntentResult } from './intents'
import { appendLog } from './turn'

/** Readiness belongs to a player and a particular handoff, never to a camera or selection. */
export function readyForPhase(state: GameState, team: TeamId, stage: 'equipment' | 'deployed'): IntentResult {
  if (state.phase !== stage) return { ok: false, error: 'This handoff is no longer open.' }
  const teams = [...new Set(state.gladiators.filter(g => !g.defeated).map(g => g.team))]
  if (!teams.includes(team)) return { ok: false, error: 'This player is not seated.' }
  const ready = [...new Set([...(state.phaseReady ?? []), team])]
  if (!teams.every(t => ready.includes(t))) return { ok: true, state: { ...state, phaseReady: ready } }
  const phase = stage === 'equipment' ? 'deployment' : 'chooseTactic'
  return { ok: true, state: appendLog({ ...state, phase, phaseReady: [], selectedId: null },
    stage === 'equipment' ? 'Both players are ready — begin deployment.' : 'Both players are ready — choose your initiation cards.') }
}
