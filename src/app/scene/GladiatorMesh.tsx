import { useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { ARENA_CONFIG, TEAM_COLORS } from '../../data'
import type { GladiatorState } from '../../rules'
import { hexToWorld } from './hexMath'
import { HealthDial } from './healthDial/HealthDial'

type Props = {
  gladiator: GladiatorState
  selected: boolean
  attackTarget: boolean
  onSelect: (id: string) => void
}

export function GladiatorMesh({
  gladiator,
  selected,
  attackTarget,
  onSelect,
}: Props) {
  const group = useRef(null)
  const [x, , z] = hexToWorld(gladiator.position, ARENA_CONFIG.hexSize)
  const teamColor = TEAM_COLORS[gladiator.team]
  const opacity = gladiator.defeated ? 0.35 : 1

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (gladiator.defeated) return
    onSelect(gladiator.id)
  }

  return (
    <group
      ref={group}
      position={[x, 0.09, z]}
      onClick={handleClick}
      onPointerOver={() => {
        if (!gladiator.defeated) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      {/* Premium base dial (HP window + stamina) — independent of pawn mesh */}
      <HealthDial
        health={gladiator.health}
        healthMax={gladiator.healthMax}
        rimColor={teamColor}
        stamina={gladiator.stamina}
        staminaMax={gladiator.staminaMax}
        defeated={gladiator.defeated}
      />

      {/* Placeholder gladiator pawn (swap-ready for future detailed models) */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <capsuleGeometry args={[0.22, 0.45, 8, 16]} />
        <meshStandardMaterial
          color={teamColor}
          roughness={0.5}
          metalness={0.1}
          transparent={gladiator.defeated}
          opacity={opacity}
        />
      </mesh>

      <mesh position={[0, 0.72, 0]}>
        <torusGeometry args={[0.24, 0.04, 8, 16]} />
        <meshStandardMaterial
          color={gladiator.accent}
          roughness={0.4}
          metalness={0.2}
          transparent={gladiator.defeated}
          opacity={opacity}
        />
      </mesh>

      {selected && !gladiator.defeated && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.58, 32]} />
          <meshBasicMaterial color="#f5e6a0" toneMapped={false} />
        </mesh>
      )}

      {attackTarget && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.64, 32]} />
          <meshBasicMaterial color="#e05040" toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}
