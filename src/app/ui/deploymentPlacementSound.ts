import { useCallback, useEffect, useRef } from 'react'
import { playMiniatureSetDownSound } from '../dice/diceSound'

/**
 * The same set-down tick pieces use when they are dropped.
 * Call the returned function when a deployment click-placement succeeds. The sound
 * plays once after that render, so a retried state update does not double it.
 */
export function useDeploymentPlacementSound(): () => void {
  const pending = useRef(false)
  useEffect(() => {
    if (!pending.current) return
    pending.current = false
    playMiniatureSetDownSound()
  })
  return useCallback(() => {
    pending.current = true
  }, [])
}
