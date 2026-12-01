import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  defeatedPlateTexture,
  numberWheelTexture,
  wheelOffsetFor,
} from './numberWheelTexture'

const BRONZE = '#8a6a3a'
const BRONZE_DARK = '#5a4424'
const BRONZE_LIGHT = '#c4a060'

type Props = {
  /** Current hit points. */
  health: number
  /** Configurable maximum (dial supports 0…max; playtest uses 6). */
  healthMax: number
  /** Team rim color (red / blue). */
  rimColor: string
  /** Current stamina (shown as a bar under the health number). */
  stamina: number
  /** Configurable stamina max. */
  staminaMax: number
  defeated?: boolean
}

/**
 * Option A — Base Dial / Number Window.
 * Reusable miniature-base health counter; independent of the gladiator mesh.
 * Stamina pips sit under the number window and yaw with the camera face.
 */
export function HealthDial({
  health,
  healthMax,
  rimColor,
  stamina,
  staminaMax,
  defeated = false,
}: Props) {
  const faceRef = useRef<THREE.Group>(null)
  const worldPos = useRef(new THREE.Vector3())
  const [displayHealth, setDisplayHealth] = useState(health)
  const animRef = useRef<{
    from: number
    to: number
    start: number
    duration: number
  } | null>(null)
  const displayRef = useRef(health)
  displayRef.current = displayHealth

  const max = Math.max(1, Math.round(healthMax))
  const wheelTex = useMemo(() => numberWheelTexture(max), [max])
  const defeatedTex = useMemo(() => defeatedPlateTexture(), [])

  // Clone texture per dial so UV offsets don't fight across instances
  const localWheel = useMemo(() => {
    const t = wheelTex.clone()
    t.needsUpdate = true
    t.offset.set(0, wheelOffsetFor(health, max))
    return t
  }, [wheelTex, max]) // eslint-disable-line react-hooks/exhaustive-deps -- seed offset once per wheel

  useEffect(() => {
    return () => {
      localWheel.dispose()
    }
  }, [localWheel])

  // Queue mechanical scroll through intermediate values
  useEffect(() => {
    const target = Math.max(0, Math.min(max, Math.round(health)))
    const current = displayRef.current
    if (target === current) return

    const steps = Math.abs(target - current)
    const duration = Math.min(900, 90 + steps * 110)
    animRef.current = {
      from: current,
      to: target,
      start: performance.now(),
      duration,
    }
  }, [health, max])

  useFrame(({ camera }) => {
    const face = faceRef.current
    if (face?.parent) {
      face.parent.getWorldPosition(worldPos.current)
      const dx = camera.position.x - worldPos.current.x
      const dz = camera.position.z - worldPos.current.z
      face.rotation.y = Math.atan2(dx, dz)
    }

    const anim = animRef.current
    if (anim) {
      const t = Math.min(1, (performance.now() - anim.start) / anim.duration)
      const eased = 1 - Math.pow(1 - t, 2.4)
      const value = anim.from + (anim.to - anim.from) * eased
      const rounded = Math.round(value)
      if (rounded !== displayRef.current) {
        setDisplayHealth(rounded)
      }
      localWheel.offset.y = wheelOffsetFor(value, max)
      localWheel.needsUpdate = true
      if (t >= 1) {
        animRef.current = null
        setDisplayHealth(anim.to)
        localWheel.offset.y = wheelOffsetFor(anim.to, max)
      }
    } else if (!defeated) {
      localWheel.offset.y = wheelOffsetFor(displayRef.current, max)
    }
  })

  const showDefeated = defeated || displayHealth <= 0

  return (
    <group>
      {/* Miniature base platter */}
      <mesh position={[0, 0.035, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.4, 0.42, 0.07, 32]} />
        <meshStandardMaterial
          color="#2a241c"
          roughness={0.9}
          metalness={0.04}
        />
      </mesh>

      {/* Team-colored rim: top ring + side band (reads clearly vs dark platter) */}
      <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.42, 48]} />
        <meshStandardMaterial
          color={rimColor}
          roughness={0.38}
          metalness={0.35}
          emissive={rimColor}
          emissiveIntensity={0.12}
        />
      </mesh>
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.43, 0.08, 48, 1, true]} />
        <meshStandardMaterial
          color={rimColor}
          roughness={0.4}
          metalness={0.3}
          side={THREE.DoubleSide}
          emissive={rimColor}
          emissiveIntensity={0.08}
        />
      </mesh>

      {/* Inner bronze ring */}
      <mesh position={[0, 0.074, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.26, 0.34, 48]} />
        <meshStandardMaterial
          color={BRONZE_DARK}
          roughness={0.55}
          metalness={0.65}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Camera-facing dial housing — pushed forward so the pawn doesn't hide it */}
      <group ref={faceRef} position={[0, 0.06, 0]}>
        <group position={[0, 0.13, 0.38]} rotation={[-0.55, 0, 0]}>
          {/* Bronze bezel body */}
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.26, 0.07]} />
            <meshStandardMaterial
              color={BRONZE}
              roughness={0.48}
              metalness={0.7}
            />
          </mesh>

          {/* Raised frame lip */}
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.28, 0.22, 0.018]} />
            <meshStandardMaterial
              color={BRONZE_LIGHT}
              roughness={0.4}
              metalness={0.75}
            />
          </mesh>

          {/* Window recess */}
          <mesh position={[0, 0.01, 0.048]}>
            <planeGeometry args={[0.19, 0.17]} />
            <meshStandardMaterial color="#1a1208" roughness={1} metalness={0} />
          </mesh>

          {/* Number wheel / defeated plate */}
          {showDefeated ? (
            <mesh position={[0, 0.01, 0.055]}>
              <planeGeometry args={[0.175, 0.155]} />
              <meshStandardMaterial
                map={defeatedTex}
                roughness={0.65}
                metalness={0.1}
              />
            </mesh>
          ) : (
            <mesh position={[0, 0.01, 0.055]}>
              <planeGeometry args={[0.175, 0.155]} />
              <meshStandardMaterial
                map={localWheel}
                roughness={0.7}
                metalness={0.05}
              />
            </mesh>
          )}

          {/* Top crown */}
          <mesh position={[0, 0.145, 0.008]} castShadow>
            <boxGeometry args={[0.34, 0.045, 0.08]} />
            <meshStandardMaterial
              color={BRONZE}
              roughness={0.5}
              metalness={0.7}
            />
          </mesh>

          <Laurel side={-1} />
          <Laurel side={1} />

          {(
            [
              [-0.12, 0.085, 0.045],
              [0.12, 0.085, 0.045],
              [-0.12, -0.08, 0.045],
              [0.12, -0.08, 0.045],
            ] as const
          ).map((p, i) => (
            <mesh key={i} position={[p[0], p[1], p[2]]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial
                color={BRONZE_LIGHT}
                roughness={0.35}
                metalness={0.85}
              />
            </mesh>
          ))}

          {/* Stamina bar — directly under the health number, faces camera with dial */}
          <StaminaBar stamina={stamina} staminaMax={staminaMax} />
        </group>
      </group>
    </group>
  )
}

function StaminaBar({
  stamina,
  staminaMax,
}: {
  stamina: number
  staminaMax: number
}) {
  const count = Math.max(1, Math.round(staminaMax))
  const pipW = 0.048
  const gap = 0.012
  const totalW = count * pipW + (count - 1) * gap
  const startX = -totalW / 2 + pipW / 2
  const y = -0.128
  const z = 0.052

  return (
    <group>
      {/* Bronze tray under the number window */}
      <mesh position={[0, y, z - 0.008]} castShadow>
        <boxGeometry args={[Math.max(totalW + 0.04, 0.28), 0.05, 0.038]} />
        <meshStandardMaterial
          color={BRONZE}
          roughness={0.5}
          metalness={0.65}
        />
      </mesh>
      {Array.from({ length: count }, (_, i) => {
        const filled = i < stamina
        return (
          <mesh
            key={i}
            position={[startX + i * (pipW + gap), y, z + 0.012]}
          >
            <boxGeometry args={[pipW, 0.032, 0.022]} />
            <meshStandardMaterial
              color={filled ? '#c9a227' : '#2a2218'}
              roughness={filled ? 0.35 : 0.85}
              metalness={filled ? 0.55 : 0.1}
              emissive={filled ? '#c9a227' : '#000000'}
              emissiveIntensity={filled ? 0.18 : 0}
            />
          </mesh>
        )
      })}
    </group>
  )
}

function Laurel({ side }: { side: -1 | 1 }) {
  return (
    <group position={[side * 0.185, 0.015, 0.025]} rotation={[0, 0, side * 0.35]}>
      {Array.from({ length: 4 }, (_, i) => (
        <mesh
          key={i}
          position={[0, -0.035 + i * 0.032, 0.008]}
          rotation={[0.15, 0, side * (0.45 - i * 0.1)]}
          scale={[0.7, 1.15, 0.35]}
        >
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial
            color={BRONZE_DARK}
            roughness={0.55}
            metalness={0.6}
          />
        </mesh>
      ))}
    </group>
  )
}
