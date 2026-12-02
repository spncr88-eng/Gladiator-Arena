import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { ARENA_CONFIG } from '../../data'
import { createPerimeterPresentation } from './perimeterPresentation'

const MODEL = '/models/arena/complete-perimeter/perimeter.glb?v=pattern-2'

/** Static architecture. Gates are decorative; rules and hex picking are unchanged. */
export function CompleteArenaPerimeter({ unlit = false }: { unlit?: boolean }) {
  const { scene } = useGLTF(MODEL)
  const { root, materials } = useMemo(() => createPerimeterPresentation(scene, unlit, ARENA_CONFIG.hexSize), [scene, unlit])
  useEffect(() => () => materials.forEach(material => material.dispose()), [materials])
  return <primitive object={root} scale={ARENA_CONFIG.hexSize} dispose={null} />
}
