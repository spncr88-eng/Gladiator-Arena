import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import { attachNearPerimeterLevel, createPerimeterPresentation, type DeferredNearLevel } from './perimeterPresentation'

export const PERIMETER_MODEL = '/models/arena/complete-perimeter/perimeter.glb?v=pattern-2'
/** Overlap ~56MB download/parse with hex/board work so wall Suspense is mostly warm. */
useGLTF.preload(PERIMETER_MODEL)

/** One near mesh per frame, and only when the camera actually needs high detail. */
const NEAR_BATCH = 1
/** Attach a little before LOD would switch so the first close frame is not bare far. */
const NEAR_APPROACH = 1.15

/** Static architecture. Gates are decorative; rules and hex picking are unchanged. */
export function CompleteArenaPerimeter({ unlit = false }: { unlit?: boolean }) {
  const { scene } = useGLTF(PERIMETER_MODEL)
  // Far-only first: ~780k tris + textures. Near (~4.8M) stays off GPU until the
  // camera approaches — default playtest orbit never needs it.
  const { root, materials, deferredNear, farDistance } = useMemo(
    () => createPerimeterPresentation(scene, unlit, ARENA_CONFIG.hexSize, { includeNear: false }),
    [scene, unlit],
  )
  const pending = useRef<DeferredNearLevel[]>([])
  const scratch = useRef(new THREE.Vector3())
  const scale = ARENA_CONFIG.hexSize

  useEffect(() => {
    pending.current = deferredNear.slice()
  }, [deferredNear])

  useEffect(() => () => materials.forEach(material => material.dispose()), [materials])

  useFrame(({ camera }) => {
    const jobs = pending.current
    if (!jobs.length) return
    const threshold = farDistance * scale * NEAR_APPROACH
    let attached = 0
    for (let i = 0; i < jobs.length && attached < NEAR_BATCH; ) {
      const job = jobs[i]!
      // LOD origins are authored in local/unscaled space; root scale matches ARENA hexSize.
      const world = scratch.current.copy(job.origin).multiplyScalar(scale)
      if (camera.position.distanceTo(world) > threshold) {
        i++
        continue
      }
      attachNearPerimeterLevel(job, farDistance)
      jobs.splice(i, 1)
      attached++
    }
  })

  return <primitive object={root} scale={scale} dispose={null} />
}
