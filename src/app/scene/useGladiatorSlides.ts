import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { HexCoord } from '../../data'
import { hexEquals, type GameState } from '../../rules'
import { committedSlidePath, type GladiatorSlide } from './gladiatorSlide'
import { prepareMiniatureSlideSound } from './miniatureSlideSound'

/** Capture the actual preview before it clears, then wait for the rules to accept the move. */
export function useGladiatorSlides(state: GameState) {
  const seen = useRef<GameState | null>(null)
  const pending = useRef<Record<string, readonly HexCoord[]>>({})
  const token = useRef(0)
  const blocked = useRef(new Set<string>())
  const [slides, setSlides] = useState<Record<string, GladiatorSlide>>({})
  const rememberPath = useCallback((id: string, path: readonly HexCoord[]) => {
    if (blocked.current.has(id) || path.length < 2) return false
    void prepareMiniatureSlideSound()
    blocked.current.add(id)
    const request = path.map(hex => ({ ...hex }))
    pending.current[id] = request
    // A rejected intent may return the identical state (no layout effect).
    // Keep only this input batch locked until an accepted visual route owns it.
    queueMicrotask(() => {
      if (pending.current[id] === request) blocked.current.delete(id)
    })
    return true
  }, [])
  const isTraveling = useCallback((id: string) => blocked.current.has(id), [])

  useLayoutEffect(() => {
    const previous = seen.current
    seen.current = state
    if (!previous) return
    const updates: Record<string, GladiatorSlide> = {}
    for (const g of state.gladiators) {
      const path = committedSlidePath(previous, state, g.id, pending.current[g.id])
      if (path) {
        const slide: GladiatorSlide = {
          path, token: ++token.current,
          playback: { elapsed: 0, passedAt: [], done: false },
          onComplete: () => {
            setSlides(current => {
              if (current[g.id]?.token !== slide.token) return current
              blocked.current.delete(g.id)
              return { ...current }
            })
          },
        }
        updates[g.id] = slide
      }
    }
    if (previous.gladiators !== state.gladiators || previous.phase !== state.phase) {
      pending.current = {}
    }
    setSlides(current => {
      const next = { ...current, ...updates }
      let changed = Object.keys(updates).length > 0
      for (const [id, slide] of Object.entries(next)) {
        const g = state.gladiators.find(fighter => fighter.id === id)
        if (!g || g.defeated || !['activation', 'betweenRound'].includes(state.phase)
          || state.nextLogId < previous.nextLogId || !hexEquals(g.position, slide.path[slide.path.length - 1]!)) {
          delete next[id]
          changed = true
        }
      }
      blocked.current = new Set(Object.entries(next).filter(([, slide]) => !slide.playback?.done).map(([id]) => id))
      return changed ? next : current
    })
  }, [state])
  const traveling = Object.values(slides).some(slide => !slide.playback?.done)
  return { slides, rememberPath, isTraveling, traveling }
}
