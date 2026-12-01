import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey, hexesInRadius, hexToWorld } from './hexMath'
import { cloneSandMaps, getSandTextures } from './sandTextures'

const HEX_Y = 0.04

function FlatHex({
  hex,
  position,
  color,
  highlight,
  sand,
  onHexClick,
}: {
  hex: HexCoord
  position: [number, number, number]
  color: string
  highlight: boolean
  sand: ReturnType<typeof cloneSandMaps>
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
          map={sand.map}
          bumpMap={sand.bumpMap}
          bumpScale={0.045}
          roughnessMap={sand.roughnessMap}
          roughness={1}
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

/** Soft tint over the shared sand map — keeps hexes readable without flat paint. */
const SAND_A = '#e8d4a8'
const SAND_B = '#d4be8e'
const SAND_FLOOR = '#c9b07a'
const SAND_RIM = '#a88958'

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

  const { floorSand, rimSand, hexSand } = useMemo(() => {
    const base = getSandTextures(512)
    return {
      floorSand: cloneSandMaps(base, 7),
      rimSand: cloneSandMaps(base, 10),
      hexSand: cloneSandMaps(base, 1.35),
    }
  }, [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[floorR, 64]} />
        <meshStandardMaterial
          color={SAND_FLOOR}
          map={floorSand.map}
          bumpMap={floorSand.bumpMap}
          bumpScale={0.06}
          roughnessMap={floorSand.roughnessMap}
          roughness={1}
          metalness={0}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]} receiveShadow>
        <ringGeometry args={[floorR * 0.92, floorR * 1.08, 64]} />
        <meshStandardMaterial
          color={SAND_RIM}
          map={rimSand.map}
          bumpMap={rimSand.bumpMap}
          bumpScale={0.05}
          roughnessMap={rimSand.roughnessMap}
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
            sand={hexSand}
            onHexClick={onHexClick}
          />
        )
      })}
    </group>
  )
}
