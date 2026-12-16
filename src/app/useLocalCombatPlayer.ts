import { useCallback, useEffect, type Dispatch, type SetStateAction } from 'react'
import type { GameState } from '../rules'
import { useRoom } from './multiplayer/client'
import { selectLocalCombatPlayer } from './localCombatPlayer'
import { usePlayerShortcuts } from './usePlayerShortcuts'

export function useLocalCombatPlayer(state: GameState, setState: Dispatch<SetStateAction<GameState>>, onSwitch?: (team: GameState['gladiators'][number]['team']) => void) {
  const room = useRoom()
  const enabled = !!state.playtest.combatPractice && !room.active
  const players = state.gladiators.slice(0, 2)
  const fighter = players.find(g => g.id === state.selectedId) ?? null
  const select = useCallback((id: string) => {
    if (enabled) setState(previous => selectLocalCombatPlayer(previous, id))
  }, [enabled, setState])

  useEffect(() => {
    if (enabled && fighter && !state.pendingAttack && !state.attackDeclaration && state.activeGladiatorId !== fighter.id) select(fighter.id)
  }, [enabled, fighter, state.pendingAttack, state.attackDeclaration, state.activeGladiatorId, select])

  usePlayerShortcuts(!room.active, index => {
    const team = state.seatOrder?.[index] ?? players[index]?.team
    const player = state.gladiators.find(g => g.team === team)
    if (!player) return
    if (enabled) select(player.id)
    onSwitch?.(player.team)
  })

  return { enabled, players, fighter, actor: enabled ? fighter?.team ?? null : null, select }
}
