import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import { obscuringWallSections } from './wallCutaway'
import { modularWallTestEnabled, trimOriginalWall } from './modularWallGeometry'

const MODEL = '/models/arena/perimeter/roman-wall-details.glb'
const MAPS = [
  ...['color', 'normal', 'roughness'].map((channel) => `/models/arena/tile-edges/sandstone-edge-${channel}.png`),
  ...['red_plaster', 'bronze'].flatMap((material) => ['basecolor', 'normal', 'roughness'].map(
    (channel) => `/models/arena/perimeter/materials/${material}_${channel}.png`,
  )),
]

/** Static Roman reliefs and wall panels. Decorative meshes never receive input. */
export function RomanWallDetails({ unlit = false }: { unlit?: boolean }) {
  const { scene } = useGLTF(MODEL)
  const sources = useTexture(MAPS)
  const test = modularWallTestEnabled()
  const { root, materials, textures, geometries } = useMemo(() => {
    const textures = sources.map((source, i) => {
      const texture = source.clone()
      texture.flipY = false
      texture.colorSpace = i % 3 === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.anisotropy = 8
      texture.needsUpdate = true
      return texture
    })
    const make = (offset: number, color: number, normal: number, metalness = 0) => unlit
      ? new THREE.MeshBasicMaterial({ color, map: textures[offset], toneMapped: false, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({
          color, map: textures[offset], normalMap: textures[offset + 1],
          normalScale: new THREE.Vector2(normal, normal), roughnessMap: textures[offset + 2],
          roughness: 1, metalness, side: THREE.DoubleSide,
        })
    const materials = {
      Stone: make(0, 0xffe3bd, 0.25),
      Plaster: make(3, 0xffffff, 0.16),
      Gold: make(6, 0xffffff, 0.1, 0.4),
      Fabric: make(3, 0xffffff, 0.08),
    }
    const root = scene.clone(true)
    root.updateMatrixWorld(true)
    const geometries: THREE.BufferGeometry[] = []
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      if (test) {
        object.geometry = trimOriginalWall(object)
        geometries.push(object.geometry)
      }
      const kind = object.name.split('_')[0] as keyof typeof materials
      object.material = materials[kind] ?? materials.Stone
      // Subpixel relief shadows alias at board distance; the cast geometry's
      // normals provide its shading while the larger architecture casts shadows.
      object.castShadow = !unlit && kind !== 'Gold'
      object.receiveShadow = !unlit
      object.raycast = () => undefined
    })
    return { root, materials: Object.values(materials), textures, geometries }
  }, [scene, sources, unlit, test])

  const lastCamera = useRef(new THREE.Vector3(Infinity, Infinity, Infinity))
  useEffect(() => { lastCamera.current.set(Infinity, Infinity, Infinity) }, [root])
  useFrame(({ camera }) => {
    if (lastCamera.current.distanceToSquared(camera.position) < 0.000001) return
    lastCamera.current.copy(camera.position)
    const hidden = obscuringWallSections(camera.position)
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.visible = !hidden.has(Number(object.name.split('_S')[1]))
    })
  })

  useEffect(() => () => {
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
    geometries.forEach((geometry) => geometry.dispose())
  }, [materials, textures, geometries])

  return <primitive object={root} scale={ARENA_CONFIG.hexSize} dispose={null} />
}
