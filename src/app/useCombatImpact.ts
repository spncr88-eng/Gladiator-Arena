import { useEffect, useRef, useState } from 'react'
import type { GameState, GladiatorState } from '../rules'
import { HammerImpact } from './scene/hammerImpact'
import { AttackImpactSound } from './scene/attackImpactSound'

/** Presentation follows committed health loss, never provisional attack dice. */
export function useCombatImpact(state: GameState) {
  const [sound] = useState(() => new AttackImpactSound())
  const [impact] = useState(() => new HammerImpact(() => sound.play()))
  const attack = state.pendingAttack
  const resolutionId = attack?.resolved ? attack.id : null
  // Mounting/reconnecting to an already resolved exchange must not replay it.
  const lastResolution = useRef(resolutionId)
  useEffect(() => { sound.prepare() }, [sound])
  useEffect(() => {
    if (resolutionId === null || lastResolution.current === resolutionId || !attack) return
    lastResolution.current = resolutionId
    const attacker = state.gladiators.find(g => g.id === attack.attackerId)
    const results = [state.lastCombat, ...(attack.additionalResults ?? [])]
    const defenders = results.filter(result => result && result.attackerId === attack.attackerId &&
      result.defenderHealthAfter < result.defenderHealthBefore)
      .map(result => state.gladiators.find(g => g.id === result!.defenderId))
      .filter((g): g is GladiatorState => !!g)
    if (attacker && defenders.length) impact.start(attacker, defenders[0], defenders.slice(1))
  }, [resolutionId, attack, state.lastCombat, state.gladiators, impact])
  useEffect(() => () => { impact.cancel(); sound.stop() }, [impact, sound])
  return impact
}
