import { useEffect } from 'react'
import type { CombatCommand, CombatExchange } from '../../rules/combatExchange'
import { combatTrayPoseAt, type CombatTrayPose } from '../../rules/combatTrayGlide'

export function useCombatTrayKeys(exchange: CombatExchange, attackId: number, canControl: boolean,
  onCommand: (command: CombatCommand) => void, getPose?: () => CombatTrayPose) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!canControl || !['attack', 'defense'].includes(exchange.stage) || Date.now() < exchange.busyUntil
        || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input,textarea,select,[role="textbox"]'))) return
      const key = event.key.toLowerCase()
      if (key === 'x') {
        event.preventDefault()
        event.stopImmediatePropagation()
        onCommand({ type: 'toggle-tray-lift', attackId })
      } else if (exchange.stage === 'attack' && !exchange.events.length && ['q', 'e'].includes(key)) {
        event.preventDefault()
        const pose = getPose?.() ?? combatTrayPoseAt(exchange, Date.now())
        onCommand({ type: 'move-trays', attackId, pose: { ...pose, yaw: pose.yaw + (key === 'q' ? 1 : -1) * Math.PI / 12 } })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [exchange, attackId, canControl, onCommand, getPose])
}
