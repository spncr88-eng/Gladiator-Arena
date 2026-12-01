import { useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { ARENA_CONFIG, TEAM_COLORS } from '../../data'
import type { GladiatorState } from '../../rules'
import { hexToWorld } from './hexMath'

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

  const stamCount = gladiator.staminaMax
  const stamSpacing = 0.14
  const stamStart = -((stamCount - 1) * stamSpacing) / 2

  const hpCount = gladiator.healthMax
  const hpSpacing = 0.09
  const hpStart = -((hpCount - 1) * hpSpacing) / 2

  return (
    <group
      ref={group}
      position={[x, 0.08, z]}
      onClick={handleClick}
      onPointerOver={() => {
        if (!gladiator.defeated) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.42, 0.1, 24]} />
        <meshStandardMaterial
          color={teamColor}
          roughness={0.55}
          metalness={0.15}
          transparent={gladiator.defeated}
          opacity={opacity}
        />
      </mesh>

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

      {/* Stamina pips (front) */}
      {Array.from({ length: stamCount }, (_, i) => {
        const filled = i < gladiator.stamina
        return (
          <mesh key={`s${i}`} position={[stamStart + i * stamSpacing, 0.02, 0.48]}>
            <boxGeometry args={[0.1, 0.05, 0.08]} />
            <meshBasicMaterial
              color={filled ? '#c9a227' : '#2a2620'}
              toneMapped={false}
            />
          </mesh>
        )
      })}

      {/* Health pips (behind base) */}
      {Array.from({ length: hpCount }, (_, i) => {
        const filled = i < gladiator.health
        return (
          <mesh key={`h${i}`} position={[hpStart + i * hpSpacing, 0.02, -0.48]}>
            <boxGeometry args={[0.07, 0.05, 0.07]} />
            <meshBasicMaterial
              color={filled ? '#c4392b' : '#2a2620'}
              toneMapped={false}
            />
          </mesh>
        )
      })}

      {selected && !gladiator.defeated && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshBasicMaterial color="#f5e6a0" toneMapped={false} />
        </mesh>
      )}

      {attackTarget && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.7, 32]} />
          <meshBasicMaterial color="#e05040" toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}
