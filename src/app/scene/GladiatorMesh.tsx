import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import { hexKey, type GladiatorState } from '../../rules'
import { STONE_TILE_TOP_Y } from './HexBoard'
import { hexToWorld, worldToHex } from './hexMath'
import { MiniatureDrag } from './miniatureDrag'
import { flushSync } from 'react-dom'
import {
  beginDeploymentDrag,
  clearDeploymentDragHover,
  commitDeploymentDrop,
  getDeploymentDragHover,
  getPendingOccupiedKey,
  updateDeploymentDragHover,
} from './deploymentDragHover'
import { playMiniatureSetDownSound, prepareTabletopAudio } from '../dice/diceSound'
import type { TabletopMotion, TablePositions } from './tabletopMotion'
import { GLADIATOR_MODELS, gladiatorModelUrl, miniatureBaseRadius, miniatureId, usesLegacyGrounding, type MiniatureId } from './gladiatorModels'
import type { HammerImpact } from './hammerImpact'
import { yawToward, type YawArrival } from './gladiatorFacing'
import { useSmoothYaw } from './smoothYaw'
import { modelFrontYaw } from './modelFrontYaw'
import type { GladiatorSlide } from './gladiatorSlide'
import { useMiniatureSlide } from './useMiniatureSlide'
import { prepareMiniatureSlideSound } from './miniatureSlideSound'

type Props = {
  slide?: GladiatorSlide
  hammerImpact?: HammerImpact
  allowDrag?: boolean
  gladiator: GladiatorState
  selected: boolean
  onSelect: (id: string) => void
  /** Hover target for Q/E and Shift+wheel rotate — no click/select required. */
  onHover?: (id: string | null) => void
  motion?: TabletopMotion
  worldPosition?: { x: number; z: number }
  /** Exact tabletop drop, without hex snapping. */
  onPlace: (id: string, position: { x: number; z: number }, resolved?: TablePositions) => void
  /** World XZ point to face (usually the rival). Null = keep model +Z. */
  faceWorld: [number, number] | null
  /** Extra yaw in radians (playtest rotate). */
  yawOffset: number
  /** Landing facing, then the enemy the piece turns toward. */
  yawArrival?: YawArrival | null
  miniature?: MiniatureId
  /** Gameplay overlay. Parented here so it follows a drag, not only the hex. */
  emblem?: ReactNode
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
  gladiator, allowDrag = true, selected, onSelect, onHover, onPlace, hammerImpact,
  worldPosition, motion, faceWorld, yawOffset, yawArrival = null, miniature, emblem, slide,
}: Props) {
  const group = useRef<THREE.Group>(null)
  const facing = useRef<THREE.Group>(null)
  const rock = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Group>(null)
  const { camera, gl, controls, scene, invalidate } = useThree()
  const playDropRef = useRef(playMiniatureSetDownSound)
  playDropRef.current = playMiniatureSetDownSound
  const drag = useRef<MiniatureDrag | null>(null)
  const lowerHeld = useRef(false)
  const pointer = useRef({ x: 0, y: 0, dirty: false })
  const pointerId = useRef(0)
  const controlsWasEnabled = useRef(true)
  const motionRef = useRef(motion)
  motionRef.current = motion
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const paintRef = useRef({ gl, scene, camera, invalidate })
  paintRef.current = { gl, scene, camera, invalidate }

  const [hexX, , hexZ] = hexToWorld(gladiator.position, ARENA_CONFIG.hexSize)
  const opacity = gladiator.defeated ? 0.35 : 1
  const modelUrl = miniature ? GLADIATOR_MODELS[miniature] : gladiatorModelUrl(gladiator)
  const baseRadius = miniatureBaseRadius(modelUrl)
  const groundY = STONE_TILE_TOP_Y + (usesLegacyGrounding(modelUrl) ? 0.05 : 0)
  const x = worldPosition?.x ?? hexX, z = worldPosition?.z ?? hexZ
  const rest = useRef({ x, z, groundY })
  rest.current = { x, z, groundY }
  const baseYaw = faceWorld ? yawToward(x, z, faceWorld[0], faceWorld[1]) : 0
  const frontId = miniature ?? miniatureId(gladiator.name)
  const frontYaw = modelFrontYaw(frontId)
  const yaw = baseYaw + frontYaw + yawOffset
  const slidePose = useMiniatureSlide(slide, x, z, frontYaw, yaw, facing)
  useSmoothYaw(
    facing,
    yaw,
    !faceWorld && yawArrival
      ? {
          land: baseYaw + frontYaw + yawArrival.land,
          settle: baseYaw + frontYaw + yawArrival.settle,
          token: yawArrival.token,
        }
      : null,
    slidePose,
  )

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
    const point = slidePose.current ?? (session?.motion ?? motionRef.current)?.positions[gladiatorIdRef.current] ?? rest.current
    const height = session?.height ?? 0
    group.current?.position.set(point.x, rest.current.groundY + height, point.z)
    if (shadow.current) shadow.current.visible = height === 0

  }
  const poseRef = useRef(applyPose)
  poseRef.current = applyPose
  useLayoutEffect(() => { applyPose() }, [x, z, groundY, selected, slide])
  const publishDragHover = () => {
    const session = drag.current
    if (!session) return
    const point = session.motion.positions[session.id]
    if (!point) {
      updateDeploymentDragHover(null)
      return
    }
    updateDeploymentDragHover(hexKey(worldToHex(point.x, point.z, ARENA_CONFIG.hexSize)))
  }

  useFrame(({ clock }) => {
    if (drag.current && pointer.current.dirty) {
      pointer.current.dirty = false
      drag.current.update(rayRef.current(pointer.current.x, pointer.current.y), pointer.current)
      publishDragHover()
    }
    applyPose()
    if (rock.current) hammerImpact?.pose(rock.current, gladiator.id, baseRadius, clock.elapsedTime)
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
      clearDeploymentDragHover()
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
      const wasRaised = session.height > 0
      const releasePointer = { x: event.clientX, y: event.clientY }
      // Hover already knows the hex — commit occupied, land, force a canvas paint, THEN click.
      // (Sound was beating the WebGL frame; gl.render keeps them in sync.)
      const releaseKey = getDeploymentDragHover()?.hoverKey ?? (() => {
        const live = session.motion.positions[session.id]
        return live ? hexKey(worldToHex(live.x, live.z, ARENA_CONFIG.hexSize)) : null
      })()
      flushSync(() => {
        commitDeploymentDrop(releaseKey)
      })
      const positions = session.finish(
        rayRef.current(releasePointer.x, releasePointer.y),
        releasePointer,
      )
      drag.current = null
      pointer.current.dirty = false
      const dropped = positions?.[session.id]
      const finalKey = dropped
        ? hexKey(worldToHex(dropped.x, dropped.z, ARENA_CONFIG.hexSize))
        : null
      if (finalKey !== getPendingOccupiedKey()) {
        flushSync(() => {
          commitDeploymentDrop(finalKey)
        })
      }
      poseRef.current()
      releaseControls()
      const paint = paintRef.current
      paint.invalidate()
      paint.gl.render(paint.scene, paint.camera)
      if (wasRaised) playDropRef.current()
      if (positions) onPlaceRef.current(session.id, positions[session.id], positions)
    }
    const lower = (value: boolean) => {
      lowerHeld.current = value
      const session = drag.current
      if (!session) return
      const touchesDown = value && session.height > 0
      session.setLowered(value, rayRef.current(pointer.current.x, pointer.current.y), pointer.current)
      pointer.current.dirty = false
      poseRef.current()
      if (touchesDown) playDropRef.current()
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
    event.nativeEvent.preventDefault()
    void prepareMiniatureSlideSound()
    if (!allowDrag || !motionRef.current) { onSelect(gladiator.id); return }
    prepareTabletopAudio()
    pointerId.current = event.pointerId
    pointer.current = { x: event.clientX, y: event.clientY, dirty: false }
    drag.current = new MiniatureDrag(motionRef.current, gladiator.id, event.point, pointerRay(event.clientX, event.clientY), pointer.current, lowerHeld.current)
    beginDeploymentDrag(hexKey(worldToHex(x, z, ARENA_CONFIG.hexSize)))
    const orbit = controls as OrbitLike | null
    controlsWasEnabled.current = orbit?.enabled ?? true
    if (orbit) orbit.enabled = false
    document.body.style.cursor = 'grabbing'
    applyPose()
    onSelect(gladiator.id)
  }

  return (
    <group ref={group} userData={{tabletopPiece:true}} onPointerDown={handlePointerDown}
      onPointerEnter={(event) => {
        event.stopPropagation()
        if (gladiator.defeated) return
        onHover?.(gladiator.id)
        if (!drag.current) document.body.style.cursor = allowDrag ? 'grab' : 'pointer'
      }}
      onPointerLeave={() => {
        onHover?.(null)
        if (!drag.current) document.body.style.cursor = 'auto'
      }}>
      <group ref={rock}>
        <group ref={facing}>
          {/* Per-miniature Suspense: one slow hero.glb must not blank the whole arena. */}
          <Suspense fallback={<GladiatorPlaceholder opacity={opacity} />}>
            <GladiatorModel url={modelUrl} opacity={opacity} />
          </Suspense>
        </group>
      </group>
      {emblem}
      {!gladiator.defeated && <>
        <group ref={shadow}>
          <ContactShadows position={[0, 0.001, 0]} opacity={0.78} scale={1.15} blur={0.85}
            far={0.5} resolution={512} frames={1} color="#100a06" />
        </group>
      </>}
    </group>
  )
}

/** Stand-in base while a hero.glb streams in — keeps the hex readable and draggable. */
function GladiatorPlaceholder({ opacity }: { opacity: number }) {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.32, 0.08, 20]} />
        <meshStandardMaterial color="#6b5a48" transparent={opacity < 1} opacity={opacity} roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <capsuleGeometry args={[0.14, 0.28, 6, 12]} />
        <meshStandardMaterial color="#8a7864" transparent={opacity < 1} opacity={opacity} roughness={0.85} />
      </mesh>
    </group>
  )
}
