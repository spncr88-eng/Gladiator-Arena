import { useEffect, useMemo } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { TABLE } from './TableSurface'
import { CHARACTER_MAT as MAT, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { characterMatMaterial, type MatAccent } from './characterMatMaterial'
import { ResourceCubes } from './ResourceCubes'

const ART = '/models/props/character-mat/character-sheet.png'
const noPicking = () => undefined

/** Empty physical player boards using Spencer's supplied artwork and accent dyes.
 * Dice/tokens will be separate meshes above the common surface, never painted in.
 */
export function CharacterMats() {
  const source = useTexture(ART)
  const map = useMemo(() => {
    const texture = source.clone()
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 16
    texture.needsUpdate = true
    return texture
  }, [source])
  useEffect(() => () => map.dispose(), [map])
  const materials = useMemo(() => Object.fromEntries(
    (['red', 'blue', 'green', 'yellow'] as MatAccent[])
      .map(accent => [accent, characterMatMaterial(map, accent)]),
  ) as Record<MatAccent, THREE.MeshStandardMaterial>, [map])
  useEffect(() => () => Object.values(materials).forEach(material => material.dispose()), [materials])

  return <group name="CharacterMats">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => (
      <group key={player} name={`CharacterMat_${player}`}
        position={[placement.x, TABLE.topY, placement.z]} rotation={[0, placement.yaw, 0]}>
        <RoundedBox args={[MAT.width + MAT.rim * 2, MAT.thickness, MAT.depth + MAT.rim * 2]}
          radius={0.018} smoothness={3} position={[0, MAT.thickness / 2, 0]}
          receiveShadow castShadow raycast={noPicking}>
          <meshStandardMaterial color="#513222" roughness={0.95} metalness={0} />
        </RoundedBox>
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
