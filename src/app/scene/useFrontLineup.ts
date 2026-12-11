import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { keyFacingDelta } from './facingTurn'
import { miniatureId, type MiniatureId } from './gladiatorModels'
import { readModelFronts, storeModelFronts } from './modelFrontYaw'

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || !!target.closest('input, textarea, select, [role="textbox"]'))

export function useFrontLineup(hoveredId: RefObject<string | null>) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(readModelFronts)
  const [note, setNote] = useState('')
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  }, [open])

  const turnFront = useCallback((delta: number) => {
    if (!openRef.current || !delta) return false
    const id = hoveredId.current
    const miniature = id ? miniatureId(id) : undefined
    if (miniature) {
      setDraft((prev) => ({ ...prev, [miniature]: (prev[miniature] ?? 0) + delta }))
    }
    return true
  }, [hoveredId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (typing(event.target)) return
      const delta = keyFacingDelta(event.key)
      if (!delta || !turnFront(delta)) return
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [turnFront])

  const lock = useCallback(async () => {
    const saved = { ...draft }
    storeModelFronts(saved)
    setNote('Fronts locked.')
    try {
      const response = await fetch('/__model-front', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(saved),
      })
      if (!response.ok) setNote('Fronts locked in this browser. The game file did not update.')
    } catch {
      setNote('Fronts locked in this browser. The game file did not update.')
    }
  }, [draft])

  return { open, setOpen, draft: draft as Record<MiniatureId, number>, note, lock, turnFront }
}
