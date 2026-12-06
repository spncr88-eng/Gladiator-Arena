import { useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { ARENA_CONFIG } from '../../data'
import { attachNearPerimeterLevel, createPerimeterPresentation } from './perimeterPresentation'

const MODEL = '/models/arena/complete-perimeter/perimeter.glb?v=pattern-2'
/** High-detail meshes attached per frame after the far ring is on screen. */
const NEAR_BATCH = 2

/** Static architecture. Gates are decorative; rules and hex picking are unchanged. */
export function CompleteArenaPerimeter({ unlit = false }: { unlit?: boolean }) {
  const { scene } = useGLTF(MODEL)
  // Far-only first: ~780k tris + textures, not the full ~4.8M high LOD in one hitch.
  const { root, materials, deferredNear, farDistance } = useMemo(
    () => createPerimeterPresentation(scene, unlit, ARENA_CONFIG.hexSize, { includeNear: false }),
    [scene, unlit],
  )
  const jobs = useRef(deferredNear)
  jobs.current = deferredNear

  useEffect(() => () => materials.forEach(material => material.dispose()), [materials])

  useEffect(() => {
    let cancelled = false
    let index = 0
    let raf = 0
    const pump = () => {
      if (cancelled) return
      const batch = jobs.current.slice(index, index + NEAR_BATCH)
      for (const job of batch) attachNearPerimeterLevel(job, farDistance)
      index += NEAR_BATCH
      if (index < jobs.current.length) raf = requestAnimationFrame(pump)
    }
    // Two frames after far ring mounts so decode/upload can settle before near uploads.
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(pump)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [deferredNear, farDistance])

  return <primitive object={root} scale={ARENA_CONFIG.hexSize} dispose={null} />
}
