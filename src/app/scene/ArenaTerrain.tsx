import { useEffect, useMemo } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'

const BASE = '/models/arena/terrain'
const MAPS = [
  `${BASE}/sandy-gravel-diffuse.jpg`, `${BASE}/sandy-gravel-nor_gl.jpg`, `${BASE}/sandy-gravel-arm.jpg`,
  '/models/arena/tile-edges/sandstone-edge-color.png',
  '/models/arena/tile-edges/sandstone-edge-normal.png',
  '/models/arena/tile-edges/sandstone-edge-roughness.png',
]

/** Decorative sand outside the hex footprint. No interaction or collision. */
export function ArenaTerrain({ unlit = false }: { unlit?: boolean }) {
  const { scene } = useGLTF(`${BASE}/terrain-border.glb`)
  const sources = useTexture(MAPS)
  const { root, textures, materials } = useMemo(() => {
    const textures = sources.map((source, index) => {
      const texture = source.clone()
      texture.flipY = false
      texture.colorSpace = index % 3 === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.anisotropy = 16
      texture.needsUpdate = true
      return texture
    })
    const materials = [0, 3].map((offset) => unlit
      ? new THREE.MeshBasicMaterial({ map: textures[offset], color: 0xffedcf, vertexColors: true, toneMapped: false })
      : new THREE.MeshStandardMaterial({
          map: textures[offset], normalMap: textures[offset + 1],
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughnessMap: textures[offset + 2], roughness: 1, metalness: 0,
          aoMap: offset === 0 ? textures[2] : null, aoMapIntensity: 0.45,
          color: 0xffedcf, vertexColors: true,
        }))
    const root = scene.clone(true)
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      const grit = object.name.startsWith('Scattered')
      object.material = materials[grit ? 1 : 0]
      object.receiveShadow = !unlit
      object.castShadow = !unlit && grit
      object.raycast = () => undefined
    })
    return { root, textures, materials }
  }, [scene, sources, unlit])
  useEffect(() => () => {
    textures.forEach((texture) => texture.dispose())
    materials.forEach((material) => material.dispose())
  }, [textures, materials])
  return <primitive object={root} scale={ARENA_CONFIG.hexSize} dispose={null} />
}
