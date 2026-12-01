import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { createBeveledHexGeometry } from './beveledHexGeometry'
import { hexKey, hexesInRadius, hexToWorld } from './hexMath'

/**
 * Shape radius + bevel must stay ≤ ~0.98·hexSize so tiles don't overlap
 * (perfect tessellation is circumradius = hexSize). Bevels form the groove.
 */
const HEX_INSET = 0.952
const HEX_DEPTH = 0.07
const HEX_BEVEL = 0.026
/** Top of tile ≈ previous play surface so miniatures stay grounded. */
const HEX_CENTER_Y = 0.045

const STONE_VARIANTS = 6
const STONE_NORMAL_SCALE = new THREE.Vector2(0.55, 0.55)
const SAND_NORMAL_SCALE = new THREE.Vector2(0.45, 0.45)
const SAND_RIM_NORMAL_SCALE = new THREE.Vector2(0.4, 0.4)

const STONE_URLS = Array.from({ length: STONE_VARIANTS }, (_, i) => [
  `/models/arena/stone-${i}-albedo.png`,
  `/models/arena/stone-${i}-normal.png`,
  `/models/arena/stone-${i}-rough.png`,
]).flat()

const SAND_URLS = [
  '/models/arena/sand-albedo.png',
  '/models/arena/sand-normal.png',
  '/models/arena/sand-rough.png',
]

function tileVariant(q: number, r: number): number {
  // Deterministic scatter — avoids checker banding
  const h = Math.imul(q, 73856093) ^ Math.imul(r, 19349663) ^ Math.imul(q + r, 83492791)
  return Math.abs(h) % STONE_VARIANTS
}

function StoneHex({
  hex,
  position,
  variant,
  geometry,
  map,
  normalMap,
  roughnessMap,
  highlight,
  onHexClick,
}: {
  hex: HexCoord
  position: [number, number, number]
  variant: number
  geometry: THREE.BufferGeometry
  map: THREE.Texture
  normalMap: THREE.Texture
  roughnessMap: THREE.Texture
  highlight: boolean
  onHexClick?: (hex: HexCoord) => void
}) {
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onHexClick || !highlight) return
    e.stopPropagation()
    onHexClick(hex)
  }

  // 60° yaw keeps flat-top alignment; varies crack orientation
  const yaw = (variant % 6) * (Math.PI / 3)

  return (
    <group>
      <mesh
        geometry={geometry}
        position={[position[0], HEX_CENTER_Y, position[2]]}
        rotation={[0, yaw, 0]}
        castShadow
        receiveShadow
        onClick={handleClick}
        onPointerOver={() => {
          if (highlight) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <meshStandardMaterial
          map={map}
          normalMap={normalMap}
          normalScale={STONE_NORMAL_SCALE}
          roughnessMap={roughnessMap}
          roughness={1}
          metalness={0}
        />
      </mesh>

      {highlight && (
        <mesh
          position={[position[0], HEX_CENTER_Y + HEX_DEPTH * 0.5 + 0.02, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={handleClick}
        >
          <circleGeometry args={[ARENA_CONFIG.hexSize * 0.55, 6]} />
          <meshBasicMaterial
            color="#d4c45a"
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}

type Props = {
  legalHexes: HexCoord[]
  onHexClick: (hex: HexCoord) => void
}

export function HexBoard({ legalHexes, onHexClick }: Props) {
  const cells = useMemo(() => hexesInRadius(ARENA_CONFIG.radius), [])
  const legalSet = useMemo(
    () => new Set(legalHexes.map(hexKey)),
    [legalHexes],
  )

  const geometry = useMemo(
    () =>
      createBeveledHexGeometry(
        ARENA_CONFIG.hexSize * HEX_INSET,
        HEX_DEPTH,
        HEX_BEVEL,
      ),
    [],
  )

  const stoneMaps = useTexture(STONE_URLS)
  const [sandAlbedo, sandNormal, sandRough] = useTexture(SAND_URLS)

  const stoneMaterials = useMemo(() => {
    const mats: {
      map: THREE.Texture
      normalMap: THREE.Texture
      roughnessMap: THREE.Texture
    }[] = []
    for (let i = 0; i < STONE_VARIANTS; i++) {
      const map = stoneMaps[i * 3]
      const normalMap = stoneMaps[i * 3 + 1]
      const roughnessMap = stoneMaps[i * 3 + 2]
      map.colorSpace = THREE.SRGBColorSpace
      normalMap.colorSpace = THREE.NoColorSpace
      roughnessMap.colorSpace = THREE.NoColorSpace
      for (const t of [map, normalMap, roughnessMap]) {
        t.wrapS = THREE.ClampToEdgeWrapping
        t.wrapT = THREE.ClampToEdgeWrapping
        t.anisotropy = 8
        t.needsUpdate = true
      }
      mats.push({ map, normalMap, roughnessMap })
    }
    return mats
  }, [stoneMaps])

  const sandTextures = useMemo(() => {
    const prep = (t: THREE.Texture, colorSpace: THREE.ColorSpace) => {
      const c = t.clone()
      c.wrapS = THREE.RepeatWrapping
      c.wrapT = THREE.RepeatWrapping
      c.repeat.set(5.5, 5.5)
      c.colorSpace = colorSpace
      c.anisotropy = 8
      c.needsUpdate = true
      return c
    }
    return {
      map: prep(sandAlbedo, THREE.SRGBColorSpace),
      normalMap: prep(sandNormal, THREE.NoColorSpace),
      roughnessMap: prep(sandRough, THREE.NoColorSpace),
    }
  }, [sandAlbedo, sandNormal, sandRough])

  // Cover outermost hex vertices, then a band of packed sand beyond
  const hexExtent =
    ARENA_CONFIG.hexSize * (ARENA_CONFIG.radius * Math.sqrt(3) + 1)
  const sandInner = hexExtent * 0.92
  const sandOuter = hexExtent * 1.22

  return (
    <group>
      {/* Compacted arena sand under + around the stone hexes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[sandOuter, 64]} />
        <meshStandardMaterial
          color="#c4a574"
          map={sandTextures.map}
          normalMap={sandTextures.normalMap}
          normalScale={SAND_NORMAL_SCALE}
          roughnessMap={sandTextures.roughnessMap}
          roughness={1}
          metalness={0}
        />
      </mesh>
      {/* Slightly darker outer falloff so the pit edge reads */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
        <ringGeometry args={[sandInner * 1.05, sandOuter * 1.02, 64]} />
        <meshStandardMaterial
          color="#9a7a4e"
          map={sandTextures.map}
          normalMap={sandTextures.normalMap}
          normalScale={SAND_RIM_NORMAL_SCALE}
          roughnessMap={sandTextures.roughnessMap}
          roughness={1}
          metalness={0}
        />
      </mesh>

      {cells.map((hex) => {
        const pos = hexToWorld(hex, ARENA_CONFIG.hexSize)
        const variant = tileVariant(hex.q, hex.r)
        const mats = stoneMaterials[variant]
        return (
          <StoneHex
            key={hexKey(hex)}
            hex={hex}
            position={pos}
            variant={variant}
            geometry={geometry}
            map={mats.map}
            normalMap={mats.normalMap}
            roughnessMap={mats.roughnessMap}
            highlight={legalSet.has(hexKey(hex))}
            onHexClick={onHexClick}
          />
        )
      })}
    </group>
  )
}
