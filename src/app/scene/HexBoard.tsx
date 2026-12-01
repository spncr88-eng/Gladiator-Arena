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
        <meshStandardMaterial color={color} roughness={0.85} metalness={0.05} />
      </mesh>

      {highlight && (
        <mesh
          position={[position[0], HEX_Y + 0.06, position[2]]}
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

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 2.2, 48]} />
        <meshStandardMaterial color="#3a342c" roughness={1} />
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
            color={checker ? '#6b5f4a' : '#5a5040'}
            highlight={highlight}
            onHexClick={onHexClick}
          />
        )
      })}
    </group>
  )
}
