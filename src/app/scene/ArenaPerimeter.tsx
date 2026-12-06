import { useEffect, useMemo } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import { RomanWallDetails } from './RomanWallDetails'
import { ModularWallTest } from './ModularWallTest'
import { modularWallTestEnabled, trimOriginalWall } from './modularWallGeometry'
import { CompleteArenaPerimeter, PERIMETER_MODEL } from './CompleteArenaPerimeter'

// Warm the approved kit as soon as this module loads (ArenaScene import), not
// when DeferredMount finally mounts the Suspense tree.
useGLTF.preload(PERIMETER_MODEL)

const MODEL = '/models/arena/perimeter/circular-perimeter.glb'
const MAPS = ['color', 'normal', 'roughness'].map((channel) =>
  `/models/arena/tile-edges/sandstone-edge-${channel}.png`,
)

/** Complete approved kit; historical comparisons remain explicitly opt-in. */
export function ArenaPerimeter({ unlit = false }: { unlit?: boolean }) {
  const mode = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('walls') : null
  return mode === 'original' || mode === 'sculpt-v1' || mode === 'three-bay'
    ? <LegacyArenaPerimeter unlit={unlit} />
    : <CompleteArenaPerimeter unlit={unlit} />
}

/** Earlier perimeter kept intact for visual comparisons. */
function LegacyArenaPerimeter({ unlit = false }: { unlit?: boolean }) {
  const { scene } = useGLTF(MODEL)
  const sources = useTexture(MAPS)
  const test = modularWallTestEnabled()
  const { root, materials, textures, geometries } = useMemo(() => {
    // GLB UV orientation differs from the hand-authored tile UVs. Clone only
    // texture state so changing flipY here cannot alter the approved floor.
    const textures = sources.map((source, i) => {
      const texture = source.clone()
      texture.flipY = false
      texture.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.anisotropy = 8
      texture.needsUpdate = true
      return texture
    })
    const materials = [0xffdfb6, 0xffe3bd].map((color) => unlit
      ? new THREE.MeshBasicMaterial({ color, map: textures[0], toneMapped: false })
      : new THREE.MeshStandardMaterial({
          color, map: textures[0], normalMap: textures[1],
          normalScale: new THREE.Vector2(0.25, 0.25),
          roughnessMap: textures[2], roughness: 1, metalness: 0,
        }))
    const root = scene.clone(true)
    root.updateMatrixWorld(true)
    const geometries: THREE.BufferGeometry[] = []
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      if (test) {
        object.geometry = trimOriginalWall(object)
        geometries.push(object.geometry)
      }
      object.material = materials[object.name.startsWith('Coping') ? 1 : 0]
      object.castShadow = !unlit
      object.receiveShadow = !unlit
      object.raycast = () => undefined
    })
    return { root, materials, textures, geometries }
  }, [scene, sources, unlit, test])

  useEffect(() => () => {
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
    geometries.forEach((geometry) => geometry.dispose())
  }, [materials, textures, geometries])

  return <>
    <primitive object={root} scale={ARENA_CONFIG.hexSize} dispose={null} />
    <RomanWallDetails unlit={unlit} />
    {test && <ModularWallTest unlit={unlit} />}
  </>
}
