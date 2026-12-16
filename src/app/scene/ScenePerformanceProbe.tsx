import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

/** Opt-in local diagnostic: /?perf=1. No work or UI in ordinary play. */
export function ScenePerformanceProbe() {
  const output = useRef<HTMLOutputElement | null>(null)
  const samples = useRef<number[]>([]), last = useRef(0), started = useRef(0)
  useEffect(() => {
    const element = document.createElement('output')
    element.id = 'scene-performance'
    element.setAttribute('aria-label', 'Scene performance')
    element.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;background:#111e;color:white;padding:8px;font:12px monospace;pointer-events:none'
    element.textContent = 'Measuring scene performance…'
    document.body.appendChild(element); output.current = element
    return () => { element.remove(); output.current = null }
  }, [])
  useFrame(({ gl }) => {
    const now = performance.now()
    if (last.current) samples.current.push(now - last.current)
    last.current = now
    if (!started.current) started.current = now
    if (now - started.current < 2000 || !samples.current.length) return
    const sorted = samples.current.sort((a, b) => a - b)
    const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
    if (output.current) output.current.textContent = `${(1000 / mean).toFixed(1)} fps · p95 ${sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .95))].toFixed(1)} ms · ${gl.info.render.triangles.toLocaleString('en-US')} triangles · ${gl.info.render.calls} draws`
    samples.current = []; started.current = now
  })
  return null
}
