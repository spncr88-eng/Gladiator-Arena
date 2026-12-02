import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'

// Revision also invalidates useGLTF's cache in the running visual preview.
const MODEL = '/models/arena/first-arena/three-bay.glb?v=foundations-1'
const PREVIOUS_MODEL = '/models/arena/modular-wall/three-section-circle.glb'

/** Three approved-sculpt panels, four shared piers; no gameplay input/collision. */
export function ModularWallTest({ unlit = false }: { unlit?: boolean }) {
  const previous = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('walls') === 'sculpt-v1'
  const { scene } = useGLTF(previous ? PREVIOUS_MODEL : MODEL)
  const { root, materials } = useMemo(() => {
    const clone = scene.clone(true)
    const materials: THREE.Material[] = []
    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      if (unlit) {
        const convert = (source: THREE.Material) => {
          const stone = source as THREE.MeshStandardMaterial
          const material = new THREE.MeshBasicMaterial({ map: stone.map, color: stone.color, toneMapped: false })
          materials.push(material)
          return material
        }
        object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material)
      }
      object.castShadow = !unlit
      object.receiveShadow = !unlit
      object.raycast = () => undefined
    })
    return { root: clone, materials }
  }, [scene, unlit])
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials])
  return <primitive object={root} scale={ARENA_CONFIG.hexSize} dispose={null} />
}
