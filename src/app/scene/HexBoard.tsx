import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey, hexesInRadius, hexToWorld } from './hexMath'

const HEX_Y = 0.04

/**
 * Packed dirt/sand sampled to match the sculpted bases on the
 * sword-shield (blue) / axe miniatures — same warm dusty brown grit.
 */
const SAND_ALBEDO = '/models/arena/sand-base.png'
const SAND_BUMP = '/models/arena/sand-bump.png'

/** Soft tint only — texture carries the real look. */
const SAND_A = '#d4c4a8'
const SAND_B = '#c4b298'
const SAND_FLOOR = '#c8b498'
const SAND_RIM = '#a89070'

function FlatHex({
  hex,
  position,
  color,
  highlight,
  map,
  bumpMap,
  onHexClick,
}: {
  hex: HexCoord
  position: [number, number, number]
  color: string
  highlight: boolean
  map: THREE.Texture
  bumpMap: THREE.Texture
  onHexClick?: (hex: HexCoord) => void
}) {
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onHexClick || !highlight) return
    e.stopPropagation()
    onHexClick(hex)
  }

  return (
    <group>
      <mesh
        position={[position[0], HEX_Y, position[2]]}
        rotation={[0, Math.PI / 6, 0]}
        receiveShadow
        onClick={handleClick}
        onPointerOver={() => {
          if (highlight) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <cylinderGeometry
          args={[ARENA_CONFIG.hexSize * 0.95, ARENA_CONFIG.hexSize * 0.95, 0.08, 6]}
        />
        <meshStandardMaterial
          color={color}
          map={map}
          bumpMap={bumpMap}
          bumpScale={0.035}
          roughness={0.98}
          metalness={0}
        />
      </mesh>

      {highlight && (
        <mesh
          position={[position[0], HEX_Y + 0.06, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={handleClick}
        >
          <circleGeometry args={[ARENA_CONFIG.hexSize * 0.55, 6]} />
          <meshBasicMaterial
            color="#e8c96a"
            transparent
            opacity={0.45}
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
  const floorR = ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 2.2

  const [albedo, bump] = useTexture([SAND_ALBEDO, SAND_BUMP])

  const { floorMap, floorBump, rimMap, rimBump, hexMap, hexBump } = useMemo(() => {
    const prep = (t: THREE.Texture, repeat: number, colorSpace: THREE.ColorSpace) => {
      const c = t.clone()
      c.wrapS = THREE.RepeatWrapping
      c.wrapT = THREE.RepeatWrapping
      c.repeat.set(repeat, repeat)
      c.colorSpace = colorSpace
      c.anisotropy = 8
      c.needsUpdate = true
      return c
    }
    return {
      floorMap: prep(albedo, 6, THREE.SRGBColorSpace),
      floorBump: prep(bump, 6, THREE.NoColorSpace),
      rimMap: prep(albedo, 9, THREE.SRGBColorSpace),
      rimBump: prep(bump, 9, THREE.NoColorSpace),
      hexMap: prep(albedo, 1.2, THREE.SRGBColorSpace),
      hexBump: prep(bump, 1.2, THREE.NoColorSpace),
    }
  }, [albedo, bump])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[floorR, 64]} />
        <meshStandardMaterial
          color={SAND_FLOOR}
          map={floorMap}
          bumpMap={floorBump}
          bumpScale={0.05}
          roughness={1}
          metalness={0}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]} receiveShadow>
        <ringGeometry args={[floorR * 0.92, floorR * 1.08, 64]} />
        <meshStandardMaterial
          color={SAND_RIM}
          map={rimMap}
          bumpMap={rimBump}
          bumpScale={0.04}
          roughness={1}
          metalness={0}
        />
      </mesh>

      {cells.map((hex) => {
        const pos = hexToWorld(hex, ARENA_CONFIG.hexSize)
        const checker = (hex.q + hex.r + 100) % 2 === 0
        const highlight = legalSet.has(hexKey(hex))
        return (
          <FlatHex
            key={hexKey(hex)}
            hex={hex}
            position={pos}
            color={checker ? SAND_A : SAND_B}
            highlight={highlight}
            map={hexMap}
            bumpMap={hexBump}
            onHexClick={onHexClick}
          />
        )
      })}
    </group>
  )
}
