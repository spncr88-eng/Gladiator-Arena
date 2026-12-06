import { useEffect, useState, type ReactNode } from 'react'

/**
 * Mount children after first paint (and optional delay) so the arena can appear
 * before heavy boards, trays, and card atlases start downloading.
 */
export function DeferredMount({ delayMs = 0, children }: { delayMs?: number; children: ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let timeoutId = 0
    let innerRaf = 0
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(() => {
        if (delayMs <= 0) setReady(true)
        else timeoutId = window.setTimeout(() => setReady(true), delayMs)
      })
    })
    return () => {
      cancelAnimationFrame(outerRaf)
      cancelAnimationFrame(innerRaf)
      window.clearTimeout(timeoutId)
    }
  }, [delayMs])
  return ready ? children : null
}
