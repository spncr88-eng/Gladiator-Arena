import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { HexCoord } from '../../data'
import { hexEquals, hexKey, movePreviewPath, traceMovePreviewPath, validatedMoveTrail, type GameState } from '../../rules'

const typing = (target: EventTarget | null) => target instanceof HTMLElement
  && (target.isContentEditable || !!target.closest('input, textarea, select, [role="textbox"], [role="dialog"]'))

/** Hold Ctrl to draw a neighbor-by-neighbor route; release to resume normal previews. */
export function useMovementPreview(state: GameState, moverId: string | null) {
  const current = useRef({ state, moverId })
  useLayoutEffect(() => { current.current = { state, moverId } }, [state, moverId])
  const held = useRef(false)
  const hovered = useRef<HexCoord | null>(null)
  const trail = useRef<HexCoord[]>([])
  const [moveTrail, setMoveTrail] = useState<HexCoord[]>([])
  const origin = state.gladiators.find(g => g.id === moverId)?.position
  const originKey = origin ? hexKey(origin) : null
  const publish = useCallback((path: HexCoord[]) => {
    if (path.length === trail.current.length && path.every((hex, i) => hexEquals(hex, trail.current[i]!))) return
    trail.current = path
    setMoveTrail(path)
  }, [])

  useLayoutEffect(() => {
    hovered.current = null
    publish([])
  }, [moverId, originKey, publish])

  const setControl = useCallback((down: boolean) => {
    if (held.current === down) return
    held.current = down
    const { state: game, moverId: id } = current.current
    const start = game.gladiators.find(g => g.id === id)?.position
    if (!id || !start) { publish([]); return }
    if (down) {
      // Freeze the currently displayed route, then let subsequent hovers extend it.
      const existing = validatedMoveTrail(game, id, trail.current)
      publish(existing ?? (hovered.current
        ? traceMovePreviewPath(game, id, hovered.current, [start]) ?? [] : [{ ...start }]))
    } else {
      publish(hovered.current ? movePreviewPath(game, id, hovered.current) ?? [] : [])
    }
  }, [publish])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Control' && !typing(event.target)) setControl(true)
    }
    const up = (event: KeyboardEvent) => {
      if (event.key === 'Control' && !event.ctrlKey) setControl(false)
    }
    const blur = () => { hovered.current = null; held.current = false; publish([]) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [publish, setControl])

  const hoverHex = useCallback((hex: HexCoord) => {
    hovered.current = { ...hex }
    const { state: game, moverId: id } = current.current
    if (!id) return
    const path = held.current ? traceMovePreviewPath(game, id, hex, trail.current)
      : movePreviewPath(game, id, hex, trail.current)
    if (path) publish(path)
  }, [publish])

  const pathForClick = useCallback((id: string, hex: HexCoord): HexCoord[] | null => {
    const { state: game, moverId: active } = current.current
    if (!held.current) return movePreviewPath(game, id, hex, trail.current)
    if (active !== id) return null
    const path = validatedMoveTrail(game, id, trail.current)
    return path && hexEquals(path[path.length - 1]!, hex) ? path : null
  }, [])
  const isTracing = useCallback(() => held.current, [])
  return { moveTrail, hoverHex, pathForClick, isTracing }
}
