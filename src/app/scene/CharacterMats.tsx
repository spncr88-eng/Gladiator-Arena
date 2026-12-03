import { useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { TABLE } from './TableSurface'
import { CHARACTER_MAT as MAT, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { characterMatMaterial, type MatAccent } from './characterMatMaterial'
import { ResourceCubes } from './ResourceCubes'
import { MAT_ART } from './characterMatArtwork'

const noPicking = () => undefined

/** Empty physical player boards using Spencer's supplied artwork and accent dyes.
 * Dice/tokens will be separate meshes above the common surface, never painted in.
 */
export function CharacterMats() {
  const source = useTexture(MAT_ART.path)
  const map = useMemo(() => {
    const texture = source.clone()
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 16
    texture.repeat.set(MAT_ART.crop.width / MAT_ART.width, MAT_ART.crop.height / MAT_ART.height)
    texture.offset.set(MAT_ART.crop.x / MAT_ART.width,
      1 - (MAT_ART.crop.y + MAT_ART.crop.height) / MAT_ART.height)
    texture.needsUpdate = true
    return texture
  }, [source])
  useEffect(() => () => map.dispose(), [map])
  const backing = useMemo(() => {
    // Match the slab's broad plan-view corners without rounding its thin edge away.
    const bevel = 0.005
    const x = MAT.width / 2 + MAT.rim - bevel
    const z = MAT.depth / 2 + MAT.rim - bevel
    const radius = 0.14
    const shape = new THREE.Shape()
    shape.moveTo(-x + radius, -z)
    shape.lineTo(x - radius, -z)
    shape.quadraticCurveTo(x, -z, x, -z + radius)
    shape.lineTo(x, z - radius)
    shape.quadraticCurveTo(x, z, x - radius, z)
    shape.lineTo(-x + radius, z)
    shape.quadraticCurveTo(-x, z, -x, z - radius)
    shape.lineTo(-x, -z + radius)
    shape.quadraticCurveTo(-x, -z, -x + radius, -z)
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: MAT.thickness - bevel * 2, steps: 1, curveSegments: 6,
      bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
    })
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(0, bevel, 0)
    return geometry
  }, [])
  useEffect(() => () => backing.dispose(), [backing])
  const materials = useMemo(() => Object.fromEntries(
    (['red', 'blue', 'green', 'yellow'] as MatAccent[])
      .map(accent => [accent, characterMatMaterial(map, accent)]),
  ) as Record<MatAccent, THREE.MeshStandardMaterial>, [map])
  useEffect(() => () => Object.values(materials).forEach(material => material.dispose()), [materials])

  return <group name="CharacterMats">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => (
      <group key={player} name={`CharacterMat_${player}`}
        position={[placement.x, TABLE.topY, placement.z]} rotation={[0, placement.yaw, 0]}>
        <mesh geometry={backing}
          receiveShadow castShadow raycast={noPicking}>
          <meshStandardMaterial color="#b18a61" roughness={0.95} metalness={0} />
        </mesh>
        <mesh name={`CharacterMat_${player}_Surface`}
          position={[0, MAT.surfaceY - TABLE.topY, 0]} rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow raycast={noPicking} material={materials[placement.accent]}>
          <planeGeometry args={[MAT.width, MAT.depth]} />
        </mesh>
      </group>
    ))}
    <ResourceCubes />
  </group>
}
