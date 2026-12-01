import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey, hexesInRadius, hexToWorld } from './hexMath'

const HEX_Y = 0.04

function FlatHex({
  hex,
  position,
  color,
  highlight,
  onHexClick,
}: {
  hex: HexCoord
  position: [number, number, number]
  color: string
  highlight: boolean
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
          roughness={0.95}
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
            opacity={0.5}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}

/** Packed arena sand — warm, matte, slight checker so hexes stay readable. */
const SAND_A = '#c9a66b'
const SAND_B = '#b8925a'
const SAND_FLOOR = '#a8824e'
const SAND_RIM = '#8f6e3f'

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

  return (
    <group>
      {/* Outer packed sand under the hex grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[floorR, 48]} />
        <meshStandardMaterial color={SAND_FLOOR} roughness={1} metalness={0} />
      </mesh>
      {/* Soft darker rim so the pit reads as a sandy bowl */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]} receiveShadow>
        <ringGeometry args={[floorR * 0.92, floorR * 1.08, 48]} />
        <meshStandardMaterial color={SAND_RIM} roughness={1} metalness={0} />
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
            onHexClick={onHexClick}
          />
        )
      })}
    </group>
  )
}
