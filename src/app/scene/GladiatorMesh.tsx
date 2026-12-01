import { useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, TEAM_COLORS, type TeamId } from '../../data'
import type { GladiatorState } from '../../rules'
import { hexToWorld } from './hexMath'
import { HealthDial } from './healthDial/HealthDial'

type Props = {
  gladiator: GladiatorState
  selected: boolean
  attackTarget: boolean
  onSelect: (id: string) => void
}

/** Team A = axe; team B = sword+shield (weaponId is shared test-heavy). */
const MODEL_BY_TEAM: Record<TeamId, string> = {
  A: '/models/gladiators/axe/hero.glb',
  B: '/models/gladiators/sword-shield/hero.glb',
}

/** Face each other across the X axis (+Z is model forward). */
function facingYaw(team: TeamId): number {
  return team === 'A' ? -Math.PI / 2 : Math.PI / 2
}

function GladiatorModel({
  url,
  opacity,
}: {
  url: string
  opacity: number
}) {
  const { scene } = useGLTF(url)

  const root = useMemo(() => {
    const cloned = scene.clone(true)
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true

      const applyMat = (mat: THREE.Material) => {
        const next = mat.clone()
        next.transparent = opacity < 1
        next.opacity = opacity
        // Keep depth writes when fully opaque so overlapping armor sorts cleanly
        next.depthWrite = opacity >= 1
        return next
      }

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(applyMat)
      } else if (mesh.material) {
        mesh.material = applyMat(mesh.material)
      }
    })
    return cloned
  }, [scene, opacity])

  // Feet at Y=0, standing height = 1 — no extra offset (unlike old capsule).
  return <primitive object={root} position={[0, 0, 0]} />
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
  const modelUrl = MODEL_BY_TEAM[gladiator.team]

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
      {/* Nudge dial above sculpted miniature base (do not rescale the hero). */}
      <group position={[0, 0.12, 0]}>
        <HealthDial
          health={gladiator.health}
          healthMax={gladiator.healthMax}
          rimColor={teamColor}
          stamina={gladiator.stamina}
          staminaMax={gladiator.staminaMax}
          defeated={gladiator.defeated}
        />
      </group>

      <group rotation={[0, facingYaw(gladiator.team), 0]}>
        <GladiatorModel url={modelUrl} opacity={opacity} />
      </group>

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

useGLTF.preload(MODEL_BY_TEAM.A)
useGLTF.preload(MODEL_BY_TEAM.B)
