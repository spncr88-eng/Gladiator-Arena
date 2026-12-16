import { useApprovedDie } from './approved/ApprovedDie'
import { approvedDieId, approvedFaceIndex, type ApprovedDieId } from './approved/approvedDice'
import { TabletopPiece } from '../scene/TabletopPieces'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { ConvexHullCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import {
  facesForColor,
  type GoldDistributionId,
  type RedDistributionId,
} from '../../data'
import type { RolledFace } from '../../rules'
import { createBeveledOctahedron } from './geometry/beveledOctahedron'
import {
  dieSurfaceProps,
  edgeMaterial,
  faceTexture,
} from './materials/faceTexture'
import { playClackSound } from './diceSound'
import {
  ensureFinesseGlyphs,
  whenFinesseGlyphsReady,
} from './symbols/glyphImages'
import {
  IDENTITY_TRAY_FRAME,
  TRAY,
  clampWorldToTray,
  isOutsideTray,
  trayLocalToWorld,
  trayWorldToLocal,
  type TrayFrame,
} from './trayFrame'

export { TRAY }

/** Free tumble before we start steering toward the rules face. */
const FREE_FLIGHT_MS = 520
/** Hard cap so combat stays snappy. */
const MAX_TOSS_MS = 2400

type Props = {
  id: number
  /** Predetermined rules result — animation must end showing this face. */
  result: RolledFace
  redDistribution: RedDistributionId
  goldDistribution: GoldDistributionId
  tossNonce: number
  onSettled: (id: number) => void
  /**
   * World frame for the tray this die belongs to. Defaults to identity
   * (standalone tray). Corner table station passes a translated/scaled frame.
   */
  trayFrame?: TrayFrame
}

/**
 * Shortest rotation from `current` that puts `localFaceNormal` pointing +Y.
 * Preserves the in-air twist as much as possible (no arbitrary Y re-spin).
 */
function orientFaceUp(
  current: THREE.Quaternion,
  localFaceNormal: THREE.Vector3,
  out = new THREE.Quaternion(),
): THREE.Quaternion {
  const worldNormal = localFaceNormal
    .clone()
    .applyQuaternion(current)
    .normalize()
  const up = new THREE.Vector3(0, 1, 0)
  // Degenerate when already aligned / anti-aligned
  if (worldNormal.dot(up) > 0.9995) {
    return out.copy(current)
  }
  if (worldNormal.dot(up) < -0.9995) {
    // 180° flip around a stable axis perpendicular to up
    const axis = new THREE.Vector3(1, 0, 0)
    return out
      .setFromAxisAngle(axis, Math.PI)
      .multiply(current)
      .normalize()
  }
  const delta = new THREE.Quaternion().setFromUnitVectors(worldNormal, up)
  return out.copy(delta).multiply(current).normalize()
}

type ApprovedArt = ReturnType<typeof useApprovedDie> & { faceNormals: THREE.Vector3[] }
export function CombatDie(props: Props) {
  const assetId = approvedDieId(props.result.color)
  return assetId ? <Suspense fallback={null}><ApprovedCombatDie {...props} assetId={assetId} /></Suspense> : <AnimatedCombatDie {...props} />
}
function ApprovedCombatDie({ assetId, ...props }: Props & { assetId: ApprovedDieId }) {
  const asset = useApprovedDie(assetId)
  const art = useMemo(() => ({ ...asset, faceNormals: facesForColor(props.result.color, props.redDistribution, props.goldDistribution)
    .map((face, i) => asset.normals[approvedFaceIndex(assetId, face.symbol, i)]!) }),
    [asset, assetId, props.result.color, props.redDistribution, props.goldDistribution])
  return <AnimatedCombatDie {...props} art={art} />
}

function AnimatedCombatDie({
  id,
  result,
  redDistribution,
  goldDistribution,
  tossNonce,
  onSettled,
  trayFrame = IDENTITY_TRAY_FRAME,
  art,
}: Props & { art?: ApprovedArt }) {
  const [restPose, setRestPose] = useState<{position:[number,number,number];q:THREE.Quaternion;bottom:number}|null>(null)
  const bodyRef = useRef<RapierRigidBody>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const settledRef = useRef(false)
  const stillFrames = useRef(0)
  const reportedNonce = useRef(-1)
  const tossStartedAt = useRef(0)
  const lastClack = useRef(0)
  const locking = useRef(false)
  const onSettledRef = useRef(onSettled)
  onSettledRef.current = onSettled
  const frameRef = useRef(trayFrame)
  frameRef.current = trayFrame

  const qCurrent = useRef(new THREE.Quaternion())
  const qDesired = useRef(new THREE.Quaternion())
  const qBlend = useRef(new THREE.Quaternion())
  const [glyphGen, setGlyphGen] = useState(0)

  useEffect(() => {
    void ensureFinesseGlyphs()
    return whenFinesseGlyphsReady(() => setGlyphGen((g) => g + 1))
  }, [])

  const { geometry, faceNormals } = useMemo(
    // Slightly less bevel → larger triangular faces for glyphs
    () => art ?? createBeveledOctahedron(0.42, 0.05),
    [art],
  )

  const materials = useMemo(() => {
    if (art) return [art.material]
    const table = facesForColor(
      result.color,
      redDistribution,
      goldDistribution,
    )
    const surface = dieSurfaceProps(result.color)
    const faceMats = table.map((f) => {
      return new THREE.MeshStandardMaterial({
        map: faceTexture(result.color, f.symbol),
        roughness: surface.roughness,
        metalness: surface.metalness,
      })
    })
    return [...faceMats, edgeMaterial(result.color)]
    // glyphGen rematerializes Precision faces once reference bitmaps load
  }, [result.color, redDistribution, goldDistribution, glyphGen, art])

  useEffect(() => {
    return () => {
      if (!art) materials.forEach((m) => m.dispose())
    }
  }, [materials, art])

  const lockToResult = (body: RapierRigidBody) => {
    const targetNormal = faceNormals[result.faceIndex]
    if (!targetNormal) return
    const rot = body.rotation()
    qCurrent.current.set(rot.x, rot.y, rot.z, rot.w)
    orientFaceUp(qCurrent.current, targetNormal, qDesired.current)
    const q = qDesired.current
    body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    body.setAngvel({ x: 0, y: 0, z: 0 }, true)
  }

  const finish = (body: RapierRigidBody, nonce: number) => {
    if (reportedNonce.current === nonce) return
    settledRef.current = true
    reportedNonce.current = nonce
    locking.current = true
    lockToResult(body)
    window.setTimeout(() => {
      locking.current = false
      const local = trayWorldToLocal(frameRef.current, body.translation())
      const r = body.rotation(), q = new THREE.Quaternion(r.x,r.y,r.z,r.w)
      const positions=geometry.getAttribute('position'), v=new THREE.Vector3()
      let bottom=Infinity
      for(let i=0;i<positions.count;i++) bottom=Math.min(bottom,v.fromBufferAttribute(positions,i).applyQuaternion(q).y)
      setRestPose({position:[local.x,local.y+bottom,local.z],q,bottom})
      onSettledRef.current(id)
    }, 60)
  }

  useEffect(() => {
    if (tossNonce === 0) return
    const body = bodyRef.current
    if (!body) return
    settledRef.current = false
    stillFrames.current = 0
    reportedNonce.current = -1
    locking.current = false
    tossStartedAt.current = performance.now()

    const local = {
      x: (Math.random() - 0.5) * 0.9 + ((id % 3) - 1) * 0.35,
      y: 1.15 + Math.random() * 0.3,
      z: (Math.random() - 0.5) * 0.7,
    }
    // setTranslation is world-space — map through the tray frame contract.
    body.setTranslation(trayLocalToWorld(frameRef.current, local), true)
    body.setRotation(
      {
        x: Math.random(),
        y: Math.random(),
        z: Math.random(),
        w: Math.random(),
      },
      true,
    )
    const s = frameRef.current.scale
    body.setLinvel(
      {
        x: (Math.random() - 0.5) * 1.0 * s,
        y: (2.8 + Math.random() * 1.0) * s,
        z: (Math.random() - 0.5) * 1.0 * s,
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

  useFrame((_, delta) => {
    if (tossNonce === 0 || settledRef.current || locking.current) return
    const body = bodyRef.current
    if (!body) return

    const targetNormal = faceNormals[result.faceIndex]
    if (!targetNormal) return

    const t = body.translation()
    const frame = frameRef.current
    if (isOutsideTray(frame, t)) {
      body.setTranslation(clampWorldToTray(frame, t), true)
      const bounce = body.linvel()
      body.setLinvel(
        { x: bounce.x * -0.2, y: Math.min(bounce.y, 0.2), z: bounce.z * -0.2 },
        true,
      )
    }

    const lv = body.linvel()
    const av = body.angvel()
    const linSpeed = Math.hypot(lv.x, lv.y, lv.z)
    const angSpeed = Math.hypot(av.x, av.y, av.z)
    const speed = linSpeed + angSpeed * 0.04
    if (speed < 0.45) stillFrames.current += 1
    else stillFrames.current = 0

    const elapsed = performance.now() - tossStartedAt.current
    const rot = body.rotation()
    qCurrent.current.set(rot.x, rot.y, rot.z, rot.w)
    orientFaceUp(qCurrent.current, targetNormal, qDesired.current)

    const worldUpness = targetNormal
      .clone()
      .applyQuaternion(qCurrent.current)
      .normalize()
      .dot(new THREE.Vector3(0, 1, 0))

    // After free flight, ease the die toward the predetermined face using the
    // shortest path from its *current* orientation — no last-second teleport.
    if (elapsed > FREE_FLIGHT_MS) {
      const settle = THREE.MathUtils.clamp(
        (elapsed - FREE_FLIGHT_MS) / 900,
        0,
        1,
      )
      const slow = 1 - THREE.MathUtils.clamp(speed / 4, 0, 1)
      // Stronger as time passes and motion dies down
      const steer = THREE.MathUtils.clamp(settle * 0.55 + slow * 0.7, 0, 1)
      const rate = 1.2 + steer * 7.5
      const alpha = 1 - Math.exp(-rate * Math.min(delta, 0.05))
      qBlend.current.copy(qCurrent.current).slerp(qDesired.current, alpha)
      const q = qBlend.current
      body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true)

      // Bleed angular velocity so physics doesn't fight the steer
      const damp = 1 - steer * 0.22
      body.setAngvel(
        { x: av.x * damp, y: av.y * damp, z: av.z * damp },
        true,
      )
    }

    const aligned = worldUpness > 0.96
    const resting = stillFrames.current > 10 && speed < 0.5
    if ((aligned && resting) || elapsed > MAX_TOSS_MS) {
      finish(body, tossNonce)
    }
  })

  if (restPose) return <TabletopPiece position={restPose.position}>
    <mesh userData={{rollNormals:faceNormals}} geometry={geometry} material={materials} quaternion={restPose.q} position={[0,-restPose.bottom,0]} castShadow receiveShadow dispose={art ? null : undefined}>
      {art && <primitive object={art.model} dispose={null} />}
    </mesh>
  </TabletopPiece>

  return (
    <RigidBody
      ref={bodyRef}
      colliders={art ? false : "hull"}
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
      {art && <ConvexHullCollider args={[geometry.getAttribute("position").array as Float32Array]} />}
      <mesh
        ref={meshRef}
        castShadow
        receiveShadow
        geometry={geometry}
        material={materials}
        dispose={art ? null : undefined}
      >
        {art && <primitive object={art.model} dispose={null} />}
      </mesh>
    </RigidBody>
  )
}
