import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { wheelFacingDelta } from './facingTurn'

type Orbit = { enabled: boolean; target: THREE.Vector3; update: () => void; saveState: () => void; reset: () => void }
const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || !!target.closest('input, textarea, select, [role="textbox"], [role="dialog"]'))

export function TabletopControls({ onFineRotate, onCancel }: { onFineRotate?: (angle: number) => void; onCancel: () => void }) {
  const { camera, gl, controls } = useThree()
  const keys = useRef(new Set<string>())
  const forward = useRef(new THREE.Vector3())
  const right = useRef(new THREE.Vector3())
  const shift = useRef(new THREE.Vector3())
  useEffect(() => { (controls as unknown as Orbit | null)?.saveState() }, [controls])
  useEffect(() => {
    const orbit = controls as unknown as Orbit | null
    if (!orbit) return

    const down = (event: KeyboardEvent) => {
      if (typing(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'Escape') {
        event.preventDefault()
        keys.current.clear()
        onCancel()
        // Piece drags handle Escape themselves; leave the camera gesture alone.
        return
      }
      if (!orbit.enabled) return
      if (event.code === 'Space' && !(event.target instanceof HTMLElement && event.target.closest('button, a, summary'))) {
        event.preventDefault()
        if (!event.repeat) { keys.current.clear(); orbit.reset() }
      }
      if (['w', 'a', 's', 'd'].includes(event.key.toLowerCase())) {
        event.preventDefault(); keys.current.add(event.key.toLowerCase())
      }
    }
    const up = (event: KeyboardEvent) => { keys.current.delete(event.key.toLowerCase()) }
    const clear = () => keys.current.clear()
    const wheel = (event: WheelEvent) => {
      if (!event.shiftKey) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (event.deltaY) onFineRotate?.(wheelFacingDelta(event.deltaY))
    }
    const canvas = gl.domElement
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    canvas.addEventListener('wheel', wheel, { capture: true, passive: false })
    return () => {
      keys.current.clear()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      canvas.removeEventListener('wheel', wheel, true)
    }
  }, [camera, gl, controls, onFineRotate, onCancel])
  useFrame((_, delta) => {
    const orbit = controls as unknown as Orbit | null
    if (!orbit?.enabled || !keys.current.size) return
    camera.getWorldDirection(forward.current)
    forward.current.y = 0
    forward.current.normalize()
    right.current.crossVectors(forward.current, camera.up).normalize()
    const k = keys.current
    shift.current.copy(forward.current).multiplyScalar((k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0))
    shift.current.addScaledVector(right.current, (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0))
    if (!shift.current.lengthSq()) return
    shift.current.normalize().multiplyScalar(Math.min(delta, 0.05) * camera.position.distanceTo(orbit.target) * 0.4)
    camera.position.add(shift.current)
    orbit.target.add(shift.current)
    orbit.update()
  })
  return null
}

