import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import {
  BLUE_FINESSE_DISTRIBUTION,
  RED_DISTRIBUTIONS,
  type DieColor,
  type RedDistributionId,
} from '../../data'
import type { RolledFace } from '../../rules'
import {
  createBeveledOctahedron,
  rotationFromTo,
} from './geometry/beveledOctahedron'
import { edgeMaterial, faceTexture } from './materials/faceTexture'
import { playClackSound } from './diceSound'

export const TRAY = {
  halfW: 2.15,
  halfD: 1.7,
  wallH: 2.5,
} as const

type Props = {
  id: number
  /** Predetermined rules result — animation must end showing this face. */
  result: RolledFace
  redDistribution: RedDistributionId
  tossNonce: number
  onSettled: (id: number) => void
}

function facesFor(color: DieColor, redDist: RedDistributionId) {
  return color === 'red'
    ? RED_DISTRIBUTIONS[redDist]
    : BLUE_FINESSE_DISTRIBUTION
}

export function CombatDie({
  id,
  result,
  redDistribution,
  tossNonce,
  onSettled,
}: Props) {
  const bodyRef = useRef<RapierRigidBody>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const settledRef = useRef(false)
  const stillFrames = useRef(0)
  const reportedNonce = useRef(-1)
  const tossStartedAt = useRef(0)
  const lastClack = useRef(0)
  const snapping = useRef(false)
  const onSettledRef = useRef(onSettled)
  onSettledRef.current = onSettled

  const { geometry, faceNormals } = useMemo(
    () => createBeveledOctahedron(0.42, 0.07),
    [],
  )

  const materials = useMemo(() => {
    const table = facesFor(result.color, redDistribution)
    const faceMats = table.map((f) => {
      return new THREE.MeshStandardMaterial({
        map: faceTexture(result.color, f.symbol),
        roughness: 0.32,
        metalness: 0.18,
      })
    })
    return [...faceMats, edgeMaterial(result.color)]
  }, [result.color, redDistribution])

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose())
    }
  }, [materials])

  const snapToResult = (body: RapierRigidBody) => {
    const targetNormal = faceNormals[result.faceIndex]
    if (!targetNormal) return
    // Rotate so this face normal points up (+Y)
    const qAlign = rotationFromTo(targetNormal, new THREE.Vector3(0, 1, 0))
    // Extra spin around Y for variety
    const qSpin = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      (id * 0.7) % (Math.PI * 2),
    )
    const q = qSpin.multiply(qAlign)
    body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    body.setAngvel({ x: 0, y: 0, z: 0 }, true)
  }

  const finish = (body: RapierRigidBody, nonce: number) => {
    if (reportedNonce.current === nonce) return
    settledRef.current = true
    reportedNonce.current = nonce
    snapping.current = true
    snapToResult(body)
    // Brief settle then report
    window.setTimeout(() => {
      snapping.current = false
      onSettledRef.current(id)
    }, 80)
  }

  useEffect(() => {
    if (tossNonce === 0) return
    const body = bodyRef.current
    if (!body) return
    settledRef.current = false
    stillFrames.current = 0
    reportedNonce.current = -1
    snapping.current = false
    tossStartedAt.current = performance.now()

    const x = (Math.random() - 0.5) * 0.9 + ((id % 3) - 1) * 0.35
    const z = (Math.random() - 0.5) * 0.7
    body.setTranslation({ x, y: 1.15 + Math.random() * 0.3, z }, true)
    body.setRotation(
      {
        x: Math.random(),
        y: Math.random(),
        z: Math.random(),
        w: Math.random(),
      },
      true,
    )
    body.setLinvel(
      {
        x: (Math.random() - 0.5) * 1.0,
        y: 2.8 + Math.random() * 1.0,
        z: (Math.random() - 0.5) * 1.0,
      },
      true,
    )
    body.setAngvel(
      {
        x: (Math.random() - 0.5) * 16,
        y: (Math.random() - 0.5) * 16,
        z: (Math.random() - 0.5) * 16,
      },
      true,
    )
    body.wakeUp()
  }, [tossNonce, id])

  useFrame(() => {
    if (tossNonce === 0 || settledRef.current || snapping.current) return
    const body = bodyRef.current
    if (!body) return

    const t = body.translation()
    const margin = 0.55
    if (
      Math.abs(t.x) > TRAY.halfW - margin ||
      Math.abs(t.z) > TRAY.halfD - margin ||
      t.y > TRAY.wallH - 0.2 ||
      t.y < -0.4
    ) {
      body.setTranslation(
        {
          x: THREE.MathUtils.clamp(t.x, -TRAY.halfW + 0.65, TRAY.halfW - 0.65),
          y: Math.max(0.5, Math.min(t.y, TRAY.wallH - 0.4)),
          z: THREE.MathUtils.clamp(t.z, -TRAY.halfD + 0.65, TRAY.halfD - 0.65),
        },
        true,
      )
      const lv = body.linvel()
      body.setLinvel({ x: lv.x * -0.2, y: Math.min(lv.y, 0.2), z: lv.z * -0.2 }, true)
    }

    const lv = body.linvel()
    const av = body.angvel()
    const speed =
      Math.hypot(lv.x, lv.y, lv.z) + Math.hypot(av.x, av.y, av.z) * 0.04
    if (speed < 0.4) stillFrames.current += 1
    else stillFrames.current = 0

    const elapsed = performance.now() - tossStartedAt.current
    // Quick settle — combat shouldn't wait long
    if (stillFrames.current > 12 || elapsed > 2200) {
      finish(body, tossNonce)
    }
  })

  return (
    <RigidBody
      ref={bodyRef}
      colliders="hull"
      restitution={0.22}
      friction={0.8}
      linearDamping={0.6}
      angularDamping={0.5}
      mass={0.5}
      position={[((id % 3) - 1) * 0.5, 0.55, (Math.floor(id / 3) - 0.4) * 0.45]}
      onCollisionEnter={(payload) => {
        const now = performance.now()
        if (now - lastClack.current < 90) return
        lastClack.current = now
        const v = payload.target.rigidBody?.linvel()
        playClackSound(
          v ? Math.min(1.4, Math.hypot(v.x, v.y, v.z) / 4) : 0.45,
        )
      }}
    >
      <mesh
        ref={meshRef}
        castShadow
        receiveShadow
        geometry={geometry}
        material={materials}
      />
    </RigidBody>
  )
}
