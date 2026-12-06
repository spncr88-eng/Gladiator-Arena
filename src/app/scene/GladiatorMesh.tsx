import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import type { GladiatorState } from '../../rules'
import { STONE_TILE_TOP_Y } from './HexBoard'
import { hexToWorld } from './hexMath'
import { MiniatureDrag } from './miniatureDrag'
import type { TabletopMotion, TablePositions } from './tabletopMotion'
import { GLADIATOR_MODELS, gladiatorModelUrl, miniatureBaseRadius, usesLegacyGrounding, type MiniatureId } from './gladiatorModels'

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
const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || !!target.closest('input, textarea, select, [role="textbox"], [role="dialog"]'))

export function GladiatorMesh({
  gladiator, allowDrag = true, selected, onSelect, onPlace,
  worldPosition, motion, faceWorld, yawOffset, miniature,
}: Props) {
  const group = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Group>(null)
  const landingShadow = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  const { camera, gl, controls } = useThree()
  const drag = useRef<MiniatureDrag | null>(null)
  const lowerHeld = useRef(false)
  const pointer = useRef({ x: 0, y: 0, dirty: false })
  const pointerId = useRef(0)
  const controlsWasEnabled = useRef(true)
  const motionRef = useRef(motion)
  motionRef.current = motion
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])

  const [hexX, , hexZ] = hexToWorld(gladiator.position, ARENA_CONFIG.hexSize)
  const opacity = gladiator.defeated ? 0.35 : 1
  const modelUrl = miniature ? GLADIATOR_MODELS[miniature] : gladiatorModelUrl(gladiator)
  const baseRadius = miniatureBaseRadius(modelUrl)
  const groundY = STONE_TILE_TOP_Y + (usesLegacyGrounding(modelUrl) ? 0.05 : 0)
  const x = worldPosition?.x ?? hexX, z = worldPosition?.z ?? hexZ
  const rest = useRef({ x, z, groundY })
  rest.current = { x, z, groundY }
  const baseYaw = faceWorld ? yawToward(x, z, faceWorld[0], faceWorld[1]) : 0
  const yaw = baseYaw + yawOffset

  const pointerRay = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    return raycaster.ray
  }
  const rayRef = useRef(pointerRay)
  rayRef.current = pointerRay
  const onPlaceRef = useRef(onPlace)
  onPlaceRef.current = onPlace
  const gladiatorIdRef = useRef(gladiator.id)
  gladiatorIdRef.current = gladiator.id

  // Keep transform ownership here. React selection/height renders must never replay old XZ props.
  const applyPose = () => {
    const session = drag.current
    const point = (session?.motion ?? motionRef.current)?.positions[gladiatorIdRef.current] ?? rest.current
    const height = session?.height ?? 0
    group.current?.position.set(point.x, rest.current.groundY + height, point.z)
    if (shadow.current) shadow.current.visible = height === 0
    // The base footprint stays on the tabletop at the exact drop XZ, independent of light direction.
    const floorOffset = STONE_TILE_TOP_Y - rest.current.groundY - height
    if (landingShadow.current) {
      landingShadow.current.visible = height > 0
      landingShadow.current.position.y = floorOffset + 0.004
    }
    if (ring.current) {
      ring.current.visible = selected || !!session
      ring.current.position.y = floorOffset + 0.006
    }
  }
  const poseRef = useRef(applyPose)
  poseRef.current = applyPose
  useLayoutEffect(() => { applyPose() }, [x, z, groundY, selected])
  useFrame(() => {
    if (drag.current && pointer.current.dirty) {
      pointer.current.dirty = false
      drag.current.update(rayRef.current(pointer.current.x, pointer.current.y), pointer.current)
    }
    applyPose()
  })

  useEffect(() => {
    const releaseControls = () => {
      document.body.style.cursor = 'auto'
      const orbit = controls as OrbitLike | null
      if (orbit) orbit.enabled = controlsWasEnabled.current
    }
    const cancel = () => {
      if (!drag.current) return
      drag.current.cancel()
      drag.current = null
      pointer.current.dirty = false
      poseRef.current()
      releaseControls()
    }
    const onMove = (event: PointerEvent) => {
      if (!drag.current || event.pointerId !== pointerId.current) return
      pointer.current = { x: event.clientX, y: event.clientY, dirty: true }
    }
    const onUp = (event: PointerEvent) => {
      const session = drag.current
      if (!session || event.button !== 0 || event.pointerId !== pointerId.current) return
      const positions = session.finish(rayRef.current(event.clientX, event.clientY), { x: event.clientX, y: event.clientY })
      drag.current = null
      pointer.current.dirty = false
      poseRef.current()
      releaseControls()
      if (positions) onPlaceRef.current(session.id, positions[session.id], positions)
    }
    const lower = (value: boolean) => {
      lowerHeld.current = value
      const session = drag.current
      if (!session) return
      session.setLowered(value, rayRef.current(pointer.current.x, pointer.current.y), pointer.current)
      pointer.current.dirty = false
      poseRef.current()
    }
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { cancel(); return }
      if (typing(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key.toLowerCase() === 'z') {
        if (drag.current) event.preventDefault()
        lower(true)
      }
    }
    const up = (event: KeyboardEvent) => { if (event.key.toLowerCase() === 'z') lower(false) }
    const blur = () => { lowerHeld.current = false; cancel() }
    window.addEventListener('blur', blur)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('blur', blur)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', cancel)
      blur()
    }
  }, [controls])

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (gladiator.defeated || event.button !== 0 || drag.current) return
    event.stopPropagation()
    if (!allowDrag || !motionRef.current) { onSelect(gladiator.id); return }
    pointerId.current = event.pointerId
    pointer.current = { x: event.clientX, y: event.clientY, dirty: false }
    drag.current = new MiniatureDrag(motionRef.current, gladiator.id, event.point, pointerRay(event.clientX, event.clientY), pointer.current, lowerHeld.current)
    const orbit = controls as OrbitLike | null
    controlsWasEnabled.current = orbit?.enabled ?? true
    if (orbit) orbit.enabled = false
    document.body.style.cursor = 'grabbing'
    applyPose()
    onSelect(gladiator.id)
  }

  return (
    <group ref={group} onPointerDown={handlePointerDown}
      onPointerOver={() => { if (!gladiator.defeated && !drag.current) document.body.style.cursor = allowDrag ? 'grab' : 'pointer' }}
      onPointerOut={() => { if (!drag.current) document.body.style.cursor = 'auto' }}>
      <group rotation={[0, yaw, 0]}>
        <GladiatorModel url={modelUrl} opacity={opacity} />
      </group>
      {!gladiator.defeated && <>
        <group ref={shadow}>
          <ContactShadows position={[0, 0.001, 0]} opacity={0.78} scale={1.15} blur={0.85}
            far={0.5} resolution={512} frames={1} color="#100a06" />
        </group>
        <mesh ref={landingShadow} visible={false} rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
          <circleGeometry args={[baseRadius, 48]} />
          <meshBasicMaterial color="#100a06" transparent opacity={0.32} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh ref={ring} visible={selected} rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
          <ringGeometry args={[baseRadius + 0.02, baseRadius + 0.07, 48]} />
          <meshBasicMaterial color="#f5e6a0" toneMapped={false} />
        </mesh>
      </>}
    </group>
  )
}
