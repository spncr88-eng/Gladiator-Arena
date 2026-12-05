import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import type { GladiatorState } from '../../rules'
import { STONE_TILE_TOP_Y } from './HexBoard'
import { hexToWorld } from './hexMath'
import { createGrabAnchor } from './grabAnchor'
import type { TabletopMotion, TablePositions } from './tabletopMotion'
import { GLADIATOR_MODELS, gladiatorModelUrl, usesLegacyGrounding, type MiniatureId } from './gladiatorModels'

type Props = {
  allowDrag?: boolean
  gladiator: GladiatorState
  selected: boolean
  onSelect: (id: string) => void
  motion?: TabletopMotion
  worldPosition?: { x: number; z: number }
  /** Exact tabletop drop, without hex snapping. */
  onPlace: (id: string, position: { x: number; z: number }, resolved?: TablePositions) => void
  /** World XZ point to face (usually the rival). Null = keep model +Z. */
  faceWorld: [number, number] | null
  /** Extra yaw in radians (playtest rotate). */
  yawOffset: number
  miniature?: MiniatureId
}


const DRAG_LIFT = 0.8
const DRAG_THRESHOLD_PX = 4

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

export const GladiatorModel = memo(function GladiatorModel({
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
    if (!usesLegacyGrounding(url)) return { root: cloned, lift: -minY }
    const maxY = box.max.y
    const span = Math.max(maxY - minY, 1e-6)
    /**
     * Concave sculpted bases: seat on the high outer underside (≈p90 of
     * bottom-band outer verts), not absolute minY, or the rim floats.
     */
    // Wider bottom band + high outer percentile ≈ visible sand-island shore.
    const bandMax = minY + span * 0.18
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
      ? samples[Math.floor(samples.length * 0.78)]!.r
      : 0
    const outerYs = samples.filter((s) => s.r >= rCut).map((s) => s.y)
    outerYs.sort((a, b) => a - b)
    const contactY = outerYs.length
      ? outerYs[Math.min(outerYs.length - 1, Math.floor(outerYs.length * 0.9))]!
      : minY
    return { root: cloned, lift: -contactY }
  }, [scene, opacity, url])

  useEffect(() => () => {
    root.traverse(object => {
      if (object instanceof THREE.Mesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach(material => material.dispose())
      }
    })
  }, [root])
  return <primitive object={root} position={[0, lift, 0]} dispose={null}/>
})

type OrbitLike = { enabled: boolean }

export function GladiatorMesh({
  gladiator,
  allowDrag = true,
  selected,
  onSelect,
  onPlace,
  worldPosition,
  motion,
  faceWorld,
  yawOffset,
  miniature,
}: Props) {
  const group = useRef<THREE.Group>(null)
  const { camera, gl, controls } = useThree()
  const [lifted, setLifted] = useState(false)
  const motionRef = useRef(motion)
  motionRef.current = motion
  const pointer = useRef({ x: 0, y: 0, dirty: false })
  const dragging = useRef(false)
  const moved = useRef(false)
  const grabOffset = useRef({ x: 0, z: 0 })
  const pointerStart = useRef({ x: 0, y: 0 })
  const controlsWasEnabled = useRef(true)
  const groundPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -STONE_TILE_TOP_Y),
    [],
  )
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const hitPoint = useMemo(() => new THREE.Vector3(), [])

  const [hexX, , hexZ] = hexToWorld(gladiator.position, ARENA_CONFIG.hexSize)
  const opacity = gladiator.defeated ? 0.35 : 1
  const modelUrl = miniature ? GLADIATOR_MODELS[miniature] : gladiatorModelUrl(gladiator)
  const groundY = STONE_TILE_TOP_Y + (usesLegacyGrounding(modelUrl) ? 0.05 : 0)

  const x = worldPosition?.x ?? hexX
  const z = worldPosition?.z ?? hexZ
  const y = lifted ? groundY + DRAG_LIFT : groundY
  const rest = useRef({ x, z, groundY })
  rest.current = { x, z, groundY }

  const baseYaw = faceWorld
    ? yawToward(x, z, faceWorld[0], faceWorld[1])
    : 0
  const yaw = baseYaw + yawOffset

  const projectToGround = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    raycaster.setFromCamera(ndc, camera)
    if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return null
    return { x: hitPoint.x, z: hitPoint.z }
  }

  const onPlaceRef = useRef(onPlace)
  onPlaceRef.current = onPlace
  const projectRef = useRef(projectToGround)
  projectRef.current = projectToGround
  const gladiatorIdRef = useRef(gladiator.id)
  gladiatorIdRef.current = gladiator.id

  // Share a lightweight base solver; update Three transforms without React renders per frame.
  useFrame(() => {
    if (!group.current) return
    const solver = motionRef.current
    if (dragging.current && pointer.current.dirty) {
      pointer.current.dirty = false
      const ground = projectRef.current(pointer.current.x, pointer.current.y)
      if (ground) solver?.move(gladiatorIdRef.current, { x: ground.x + grabOffset.current.x, z: ground.z + grabOffset.current.z })
    }
    const point = solver?.positions[gladiatorIdRef.current] ?? rest.current
    const height = dragging.current ? DRAG_LIFT : 0
    group.current.position.set(point.x, rest.current.groundY + height, point.z)
  })

  useEffect(() => {
    const restore = () => {
      pointer.current.dirty = false
      motionRef.current?.cancel()
      const point = motionRef.current?.positions[gladiatorIdRef.current] ?? rest.current
      group.current?.position.set(point.x, rest.current.groundY, point.z)
      setLifted(false)
    }
    const finish = (clientX: number, clientY: number) => {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor = 'auto'
      const orbit = controls as OrbitLike | null
      if (orbit) orbit.enabled = controlsWasEnabled.current

      const ground = projectRef.current(clientX, clientY)
      pointer.current.dirty = false
      const current = motionRef.current?.positions[gladiatorIdRef.current] ?? rest.current
      group.current?.position.set(current.x, rest.current.groundY, current.z)
      setLifted(false)
      if (!ground || !moved.current) {
        moved.current = false
        restore()
        return
      }
      moved.current = false
      const solver = motionRef.current
      solver?.move(gladiatorIdRef.current, { x: ground.x + grabOffset.current.x, z: ground.z + grabOffset.current.z })
      const positions = solver?.finish()
      const landed = positions?.[gladiatorIdRef.current] ?? rest.current
      group.current?.position.set(landed.x, rest.current.groundY, landed.z)
      onPlaceRef.current(gladiatorIdRef.current, landed, positions)
    }
    const onMove = (ev: PointerEvent) => {
      if (!dragging.current) return
      const dx = ev.clientX - pointerStart.current.x
      const dy = ev.clientY - pointerStart.current.y
      if (dx * dx + dy * dy > DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) {
        moved.current = true
      }
      pointer.current = { x: ev.clientX, y: ev.clientY, dirty: true }
    }
    const onUp = (ev: PointerEvent) => finish(ev.clientX, ev.clientY)
    const cancel = () => {
      if (!dragging.current) return
      dragging.current = false
      moved.current = false
      restore()
      document.body.style.cursor = 'auto'
      const orbit = controls as OrbitLike | null
      if (orbit) orbit.enabled = controlsWasEnabled.current
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel() }
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', escape)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', escape)
      cancel()
    }
  }, [controls])

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (gladiator.defeated) return
    if (e.button !== 0) return
    e.stopPropagation()
    if (!allowDrag) { onSelect(gladiator.id); return }
    motionRef.current?.begin()
    dragging.current = true
    moved.current = false
    pointerStart.current = { x: e.clientX, y: e.clientY }
    onSelect(gladiator.id)
    const orbit = controls as OrbitLike | null
    controlsWasEnabled.current = orbit?.enabled ?? true
    if (orbit) orbit.enabled = false
    document.body.style.cursor = 'grabbing'
    const anchor = createGrabAnchor(e.point, { x, z }, DRAG_LIFT)
    groundPlane.copy(anchor.plane)
    grabOffset.current = anchor.offset
    const ground = projectToGround(e.clientX, e.clientY)
    if (ground) {
      motionRef.current?.move(gladiator.id, { x: ground.x + anchor.offset.x, z: ground.z + anchor.offset.z })
      const point = motionRef.current?.positions[gladiator.id] ?? { x, z }
      group.current?.position.set(point.x, groundY + DRAG_LIFT, point.z)
      setLifted(true)
    }
  }

  return (
    <group
      ref={group}
      position={[x, y, z]}
      onPointerDown={handlePointerDown}
      onPointerOver={() => {
        if (!gladiator.defeated && !dragging.current) {
          document.body.style.cursor = allowDrag ? 'grab' : 'pointer'
        }
      }}
      onPointerOut={() => {
        if (!dragging.current) document.body.style.cursor = 'auto'
      }}
    >
      <group rotation={[0, yaw, 0]}>
        <GladiatorModel url={modelUrl} opacity={opacity} />
      </group>

      {!gladiator.defeated && (
        <group visible={!lifted}>
        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={0.78}
          scale={1.15}
          blur={0.85}
          far={0.5}
          resolution={512}
          frames={1}
          color="#100a06"
        />
        </group>
      )}

      {(selected || lifted) && !gladiator.defeated && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.58, 32]} />
          <meshBasicMaterial color="#f5e6a0" toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}
