import { useGLTF } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { FloatingTrayParams } from './floatingTrayTypes'
import { fitWoodenGeometry, WOODEN_TRAY_URL } from './woodenTrayVisual'

/** Approved wooden shell. Physics and pointer surfaces belong to FloatingDiceTray. */
export function WoodenTrayShell({ params }: { params: FloatingTrayParams }) {
  const { scene } = useGLTF(WOODEN_TRAY_URL)
  const gl = useThree(state => state.gl)
  const source = useMemo(() => {
    let found: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined
    scene.traverse(object => { if ((object as THREE.Mesh).isMesh) found = object as typeof found })
    if (!found || Array.isArray(found.material) || !found.material.isMeshStandardMaterial)
      throw new Error('Unsupported wooden tray asset')
    return found
  }, [scene])
  const geometry = useMemo(() => fitWoodenGeometry(source.geometry, params),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only dimensions affect the geometry
    [source, params.width, params.depth, params.floorThickness, params.wallHeight, params.wallThickness])
  useEffect(() => {
    for (const texture of [source.material.map, source.material.normalMap, source.material.roughnessMap, source.material.metalnessMap]) {
      if (texture && texture.anisotropy !== gl.capabilities.getMaxAnisotropy()) {
        texture.anisotropy = gl.capabilities.getMaxAnisotropy()
        texture.needsUpdate = true
      }
    }
  }, [source, gl])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh name="Approved wooden tray alternate" geometry={geometry} material={source.material}
    castShadow receiveShadow raycast={() => {}} dispose={null} />
}
