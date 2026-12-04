import { useEffect, useMemo, useState } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { facesForColor, isArmorDieColor, type DieColor } from '../../../data'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { faceTexture, edgeMaterial } from '../../dice/materials/faceTexture'
import { ensureFinesseGlyphs, whenFinesseGlyphsReady } from '../../dice/symbols/glyphImages'
import { RESOURCE_CUBE } from '../resourceCubeLayout'
import { characterMatMaterial, type MatAccent } from '../characterMatMaterial'
import { cropTexture, labelTexture, MASTER, type RectPixels } from './textures'

export const SURFACE = 0.09
export function StoneSurface({ x, z, width, depth }: { x: number; z: number; width: number; depth: number }) {
  // The top textures have hex-shaped padded borders. Reuse the dedicated quiet
  // stone material here: its rectangular maps tile without those edge artifacts.
  const sources = useTexture(['color', 'normal', 'roughness'].map(channel => `/models/arena/tile-edges/sandstone-edge-${channel}.png`))
  const [sourceColor, sourceNormal, sourceRoughness] = sources
  const maps = useMemo(() => [sourceColor, sourceNormal, sourceRoughness].map((source, index) => {
    const map = source.clone()
    map.colorSpace = index === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
    map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
    map.repeat.set(width / 3, depth / 3); map.anisotropy = 16; map.needsUpdate = true
    return map
  }), [sourceColor, sourceNormal, sourceRoughness, width, depth])
  useEffect(() => () => maps.forEach(map => map.dispose()), [maps])
  return <mesh position={[x, SURFACE + 0.002, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[width - 0.12, depth - 0.12]} />
    <meshStandardMaterial map={maps[0]} normalMap={maps[1]} normalScale={new THREE.Vector2(0.25, 0.25)} roughnessMap={maps[2]} roughness={1}
      polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
  </mesh>
}
export function ArtPatch({ rect, width, depth, x = 0, z = 0, y = SURFACE + 0.01, theme = 'red' }: {
  rect: RectPixels; width: number; depth: number; x?: number; z?: number; y?: number; theme?: MatAccent
}) {
  const source = useTexture(MASTER)
  const [rx, ry, rw, rh] = rect
  const map = useMemo(() => cropTexture(source, [rx, ry, rw, rh]), [source, rx, ry, rw, rh])
  const material = useMemo(() => characterMatMaterial(map, theme), [map, theme])
  useEffect(() => () => { map.dispose(); material.dispose() }, [map, material])
  return <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} material={material} receiveShadow>
    <planeGeometry args={[width, depth]} />
  </mesh>
}
export function Plaque({ text, x, z, width, depth = 0.28, theme }: { text: string; x: number; z: number; width: number; depth?: number; theme: MatAccent }) {
  const map = useMemo(() => labelTexture(text, theme), [text, theme])
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={[x, SURFACE + 0.075, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[width, depth]} /><meshStandardMaterial map={map} roughness={0.85} />
  </mesh>
}
export function StoneBlock({ x, z, width, depth, height = 0.06, y = SURFACE + 0.015, color = '#bd965d' }: {
  x: number; z: number; width: number; depth: number; height?: number; y?: number; color?: string
}) {
  return <RoundedBox args={[width, height, depth]} radius={Math.min(0.04, height / 2)} smoothness={3} position={[x, y, z]} receiveShadow castShadow>
    <meshStandardMaterial color={color} roughness={0.9} />
  </RoundedBox>
}
export function SampleCube({ x, z, kind }: { x: number; z: number; kind: 'stamina' | 'focus' }) {
  // Same square geometry proportions, bevel and material recipe as ResourceCubes.
  const scale = 1.65
  return <RoundedBox args={[RESOURCE_CUBE.edge * scale, RESOURCE_CUBE.edge * scale, RESOURCE_CUBE.edge * scale]} radius={RESOURCE_CUBE.bevel * scale} smoothness={2}
    position={[x, SURFACE + 0.07 + RESOURCE_CUBE.edge * scale / 2, z]} castShadow receiveShadow>
    <meshPhysicalMaterial color={kind === 'stamina' ? '#ffb600' : '#790fc0'} roughness={0.3} metalness={0.05} clearcoat={0.3} clearcoatRoughness={0.25} />
  </RoundedBox>
}
export function SampleDie({ color, x, z, index }: { color: DieColor; x: number; z: number; index: number }) {
  const [glyphReady, setGlyphReady] = useState(false)
  useEffect(() => {
    void ensureFinesseGlyphs().then(() => setGlyphReady(true))
    return whenFinesseGlyphsReady(() => setGlyphReady(true))
  }, [])
  const { geometry, faceNormals } = useMemo(() => createBeveledOctahedron(0.42, 0.05), [])
  const materials = useMemo(() => {
    // Re-read shared face textures once their existing glyph bitmaps are ready.
    void glyphReady
    const metallic = isArmorDieColor(color)
    return [...facesForColor(color, 'E', 'doubleHeavy').map(f => new THREE.MeshStandardMaterial({
      map: faceTexture(color, f.symbol), roughness: metallic ? 0.24 : 0.32, metalness: metallic ? 0.65 : 0.18,
    })), edgeMaterial(color)]
  }, [color, glyphReady])
  useEffect(() => () => materials.forEach(m => m.dispose()), [materials])
  useEffect(() => () => geometry.dispose(), [geometry])
  const rotation = useMemo(() => new THREE.Quaternion().setFromUnitVectors(faceNormals[index % 8], new THREE.Vector3(0, 1, 0)), [faceNormals, index])
  return <mesh geometry={geometry} material={materials} quaternion={rotation} scale={0.37} position={[x, SURFACE + 0.16, z]} castShadow receiveShadow />
}
