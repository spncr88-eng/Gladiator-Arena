import { useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { ContactShadows, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type TeamId } from '../../data'
import type { GladiatorState } from '../../rules'
import { STONE_TILE_TOP_Y } from './HexBoard'
import { hexToWorld } from './hexMath'

type Props = {
  gladiator: GladiatorState
  selected: boolean
  attackTarget: boolean
  onSelect: (id: string) => void
  /** World XZ point to face (usually the rival). Null = keep model +Z. */
  faceWorld: [number, number] | null
  /** Extra yaw in radians (playtest rotate). */
  yawOffset: number
}

/** Team A = axe; team B = sword+shield (weaponId is shared test-heavy). */
const MODEL_BY_TEAM: Record<TeamId, string> = {
  A: '/models/gladiators/axe/hero.glb',
  B: '/models/gladiators/sword-shield/hero.glb',
}

/**
 * Yaw so model +Z aims at (targetX, targetZ) from (fromX, fromZ).
 * Three.js Y-up: after rotY(θ), local +Z → (sin θ, 0, cos θ).
 */
export function yawToward(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
): number {
  const dx = targetX - fromX
  const dz = targetZ - fromZ
  if (dx * dx + dz * dz < 1e-8) return 0
  return Math.atan2(dx, dz)
}

function GladiatorModel({
  url,
  opacity,
}: {
  url: string
  opacity: number
}) {
  const { scene } = useGLTF(url)

  const { root, lift } = useMemo(() => {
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
        next.depthWrite = opacity >= 1
        return next
      }

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(applyMat)
      } else if (mesh.material) {
        mesh.material = applyMat(mesh.material)
      }
    })

    cloned.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(cloned)
    const minY = box.min.y
    const maxY = box.max.y
    const span = Math.max(maxY - minY, 1e-6)
    // Bottom band: concave bases have rim above absolute minY — seat on the rim.
    const bandMax = minY + span * 0.06
    const samples: { y: number; r: number }[] = []
    const v = new THREE.Vector3()
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh || !mesh.geometry) return
      const pos = mesh.geometry.attributes.position
      if (!pos) return
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
        if (v.y > bandMax) continue
        samples.push({ y: v.y, r: Math.hypot(v.x, v.z) })
      }
    })
    samples.sort((a, b) => a.r - b.r)
    const rCut = samples.length
      ? samples[Math.floor(samples.length * 0.7)]!.r
      : 0
    let rimY = minY
    for (const s of samples) {
      if (s.r >= rCut) rimY = Math.max(rimY, s.y)
    }
    return { root: cloned, lift: -rimY }
  }, [scene, opacity])

  return <primitive object={root} position={[0, lift, 0]} />
}

export function GladiatorMesh({
  gladiator,
  selected,
  attackTarget,
  onSelect,
  faceWorld,
  yawOffset,
}: Props) {
  const group = useRef(null)
  const [x, , z] = hexToWorld(gladiator.position, ARENA_CONFIG.hexSize)
  const opacity = gladiator.defeated ? 0.35 : 1
  const modelUrl = MODEL_BY_TEAM[gladiator.team]

  const baseYaw = faceWorld
    ? yawToward(x, z, faceWorld[0], faceWorld[1])
    : 0
  const yaw = baseYaw + yawOffset

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (gladiator.defeated) return
    onSelect(gladiator.id)
  }

  // Rim sits on the tile; tiny sink kills any remaining halo.
  const groundY = STONE_TILE_TOP_Y - 0.006

  return (
    <group
      ref={group}
      position={[x, groundY, z]}
      onClick={handleClick}
      onPointerOver={() => {
        if (!gladiator.defeated) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <group rotation={[0, yaw, 0]}>
        <GladiatorModel url={modelUrl} opacity={opacity} />
      </group>

      {!gladiator.defeated && (
        <>
          {/* Tight dark disc for immediate contact */}
          <mesh
            position={[0, 0.0015, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={-1}
          >
            <circleGeometry args={[0.36, 32]} />
            <meshBasicMaterial
              color="#120c08"
              transparent
              opacity={0.38}
              depthWrite={false}
            />
          </mesh>
          <ContactShadows
            position={[0, 0.0005, 0]}
            opacity={0.72}
            scale={1.2}
            blur={0.95}
            far={0.55}
            resolution={512}
            frames={48}
            color="#140c06"
          />
        </>
      )}

      {selected && !gladiator.defeated && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.58, 32]} />
          <meshBasicMaterial color="#f5e6a0" toneMapped={false} />
        </mesh>
      )}

      {attackTarget && (
        <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.64, 32]} />
          <meshBasicMaterial color="#e05040" toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

useGLTF.preload(MODEL_BY_TEAM.A)
useGLTF.preload(MODEL_BY_TEAM.B)
