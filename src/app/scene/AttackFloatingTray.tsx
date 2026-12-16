import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3, type Group, type Object3D } from 'three'
import type { TeamId } from '../../data'
import { FloatingDiceTray } from '../dice/floatingTray'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'
import { AttackDiceLoading, attackDiceSources } from './attackDiceLoading'
import { playAttackDiceLoadingSound } from './attackDiceLoadingSound'
import type { AttackTrayRollState } from './attackTrayRoll'
import {
  ATTACK_TRAY_BOB,
  ATTACK_TRAY_FLOAT_HEIGHT,
  ATTACK_TRAY_REST,
  attackTrayAnchor,
  attackTrayParams,
  clampTraySlide,
  toggleTrayLift,
  trayMustRiseBeforeReturn,
} from './attackTrayHover'
import { keyFacingDelta, wheelFacingDelta } from './facingTurn'
import {
  readAttackTrayPlace,
  rememberAttackTrayPlace,
  mirroredYaw,
  trayPlaceForSeat,
  trayPlaceToRemember,
} from './attackTrayMemory'
import { getTraySoundSettings, playTrayFlyInSound, playTrayLandSound, playTrayLiftOffSound, playTrayXSound } from './trayFlySound'
import {
  getTrayMomentum,
  glideWithinBounds,
  planFloatingRelease,
  TRAY_GESTURE_MEMORY,
  trayGlidePoint,
  type GlideSample,
  type TrayGlidePlan,
} from './trayGlide'
import {
  adoptTrayFacing,
  consumeTrayPose,
  defaultTrayYaw,
  reportTrayYaw,
  stepLockedTrayRotation,
  trayRotationIndex,
} from './trayRotation'
import {
  ATTACK_TRAY_FLIGHT_SECONDS,
  attackArrivalPose,
  attackTrayFlightFrame,
  ATTACK_TRAY_LOW_DESCENT_START,
  homeTrayFlightPose,
  type TrayFlightPose,
} from './attackTrayFlight'

const ignoreRaycast = () => {}

type Props = {
  pool?: readonly { color: string; count: number }[]
  team: TeamId
  /** Attacking miniature, world XZ. The first attack of a match starts beside this point. */
  gladiatorX: number
  gladiatorZ: number
  /** Attack openings use the locked facing and then remember where the tray was left. */
  fromAttack?: boolean
  /** End attack: fly back to the board, then tell the table the trip is over. */
  returning?: boolean
  onReturned?: () => void
  onRollState?: (state: AttackTrayRollState | null) => void
}

/**
 * Floating dice tray after Attack is pressed. The first opening of a match
 * sits beside the attacker, facing the locked default. Later openings return
 * to the last place and facing the player left it in.
 */
export function AttackFloatingTray({
  pool,
  team,
  gladiatorX,
  gladiatorZ,
  fromAttack = false,
  returning = false,
  onReturned,
  onRollState,
}: Props) {
  const anchor = attackTrayAnchor(team, gladiatorX, gladiatorZ)
  const anchorRef = useRef(anchor)
  anchorRef.current = anchor
  const fromAttackRef = useRef(fromAttack)
  fromAttackRef.current = fromAttack
  const teamRef = useRef(team)
  teamRef.current = team
  const opening = fromAttack
    ? trayPlaceForSeat(team, readAttackTrayPlace(), anchor, defaultTrayYaw())
    : null
  const root = useRef<Group>(null)
  const bob = useRef<Group>(null)
  const place = useRef({ x: opening?.x ?? anchor.x, z: opening?.z ?? anchor.z })
  const yaw = useRef(opening?.yaw ?? 0)
  const persistPlace = () => {
    if (!fromAttackRef.current) return
    rememberAttackTrayPlace(trayPlaceToRemember(teamRef.current, {
      x: place.current.x,
      z: place.current.z,
      yaw: yaw.current,
      index: trayRotationIndex(),
    }))
  }
  const persistRef = useRef(persistPlace)
  persistRef.current = persistPlace
  const hovered = useRef(false)
  const spin = useRef<Group>(null)
  const body = useRef<Group>(null)
  /** 1 is the hover height. 0 is resting on the stone. */
  const lift = useRef(1)
  const liftTarget = useRef(1)
  const drag = useRef<{
    pointerId: number
    offsetX: number
    offsetZ: number
    samples: GlideSample[]
  } | null>(null)
  const glide = useRef<TrayGlidePlan | null>(null)
  const flight = useRef<{
    from: TrayFlightPose
    to: TrayFlightPose
    index: number
    started: number
  } | null>(null)
  const flying = useRef(false)
  const loading = useRef(false)
  const unloading = useRef(false)
  const loadedDice = useRef<AttackDiceLoading | null>(null)
  const rollPhase = useRef<AttackTrayRollState['phase']>('loading')
  const onRollStateRef = useRef(onRollState)
  onRollStateRef.current = onRollState
  const returningRef = useRef(returning)
  returningRef.current = returning
  const publishRollState = (phase: AttackTrayRollState['phase']) => {
    rollPhase.current = phase
    onRollStateRef.current?.({ phase, colors: loadedDice.current?.colors ?? [], roll: (results) => {
      if (rollPhase.current !== 'ready' || flying.current || returningRef.current || drag.current) return false
      if (!loadedDice.current?.roll(performance.now() / 1000, Math.random, results)) return false
      publishRollState('rolling')
      return true
    } })
  }
  const publishRollRef = useRef(publishRollState)
  publishRollRef.current = publishRollState
  const returningFlight = useRef(false)
  /** This return left the stone. The crossing whoosh and the landing still match a return from the air. */
  const returnFromGround = useRef(false)
  /** Inbound clips wait until their saved start time, measured from lift-off. */
  const liftSoundPending = useRef(false)
  const flySoundPending = useRef(false)
  /** Home landing starts as the return flight begins to drop. */
  const landSoundPending = useRef(false)
  /** Hover spot to remember while the tray is visually flying home. */
  const returnParked = useRef<{ x: number; z: number; yaw: number; index: number } | null>(null)
  const onReturnedRef = useRef(onReturned)
  onReturnedRef.current = onReturned
  const { camera, gl, scene } = useThree()
  const raycaster = useMemo(() => new Raycaster(), [])
  const ndc = useMemo(() => new Vector2(), [])
  const hit = useMemo(() => new Vector3(), [])
  const plane = useRef(new Plane(new Vector3(0, 1, 0), -(anchor.y + ATTACK_TRAY_FLOAT_HEIGHT)))
  const groundY = anchor.y

  useLayoutEffect(() => {
    if (!fromAttack) return
    publishRollRef.current('loading')
    const spot = anchorRef.current
    const next = trayPlaceForSeat(team, readAttackTrayPlace(), spot, defaultTrayYaw())
    const home = homeTrayFlightPose(team, spot.y)
    const goal = attackArrivalPose(next)
    if (home) {
      flight.current = { from: home, to: goal, index: next.index, started: performance.now() / 1000 }
      flying.current = true
      loading.current = true
      liftSoundPending.current = true
      flySoundPending.current = true
      landSoundPending.current = false
      returnFromGround.current = false
      place.current.x = home.x
      place.current.z = home.z
      yaw.current = home.yaw
      root.current?.position.set(home.x, spot.y, home.z)
      if (spin.current) spin.current.rotation.y = home.yaw
      if (body.current) body.current.position.y = home.bodyY
    } else {
      flight.current = null
      flying.current = false
      place.current.x = next.x
      place.current.z = next.z
      yaw.current = next.yaw
      root.current?.position.set(next.x, spot.y, next.z)
      if (spin.current) spin.current.rotation.y = next.yaw
      adoptTrayFacing(next.yaw, next.index)
    }
    return () => {
      onRollStateRef.current?.(null)
      loading.current = false
      unloading.current = false
      loadedDice.current?.dispose()
      loadedDice.current = null
      if (returnParked.current) {
        rememberAttackTrayPlace(trayPlaceToRemember(team, returnParked.current))
        returnParked.current = null
        flying.current = false
        returningFlight.current = false
        returnFromGround.current = false
        return
      }
      let index = trayRotationIndex()
      if (flying.current && flight.current) {
        place.current.x = flight.current.to.x
        place.current.z = flight.current.to.z
        yaw.current = flight.current.to.yaw
        index = flight.current.index
        flying.current = false
      }
      const coast = glide.current
      if (coast) {
        const settled = trayGlidePoint(coast, coast.startedAt + coast.duration)
        const bounded = glideWithinBounds(settled, clampTraySlide)
        place.current.x = bounded.place.x
        place.current.z = bounded.place.z
        glide.current = null
      }
      rememberAttackTrayPlace(trayPlaceToRemember(team, {
        x: place.current.x,
        z: place.current.z,
        yaw: yaw.current,
        index,
      }))
    }
  }, [fromAttack, team])

  const beginReturnFlight = (fromGround = false) => {
    // End Attack during loading sends dice back from their current pose; during departure it returns
    // from the actual displayed pose, without jumping to the hover height.
    if (loading.current) {
      loading.current = false
      if (loadedDice.current) {
        loadedDice.current.beginReturn(performance.now() / 1000)
        unloading.current = true
      } else {
        flying.current = false
        onReturnedRef.current?.()
      }
      return
    }
    const home = homeTrayFlightPose(teamRef.current, anchorRef.current.y)
    if (!home) {
      onReturnedRef.current?.()
      return
    }
    const index = trayRotationIndex()
    if (!returnParked.current) {
      returnParked.current = {
        x: place.current.x,
        z: place.current.z,
        yaw: yaw.current,
        index,
      }
    }
    flight.current = {
      from: {
        x: place.current.x,
        z: place.current.z,
        bodyY: body.current?.position.y ?? (fromGround ? ATTACK_TRAY_REST : ATTACK_TRAY_FLOAT_HEIGHT),
        yaw: yaw.current,
      },
      to: home,
      index,
      started: performance.now() / 1000,
    }
    returnFromGround.current = fromGround
    flying.current = true
    returningFlight.current = true
    lift.current = 1
    liftTarget.current = 1
    liftSoundPending.current = fromGround
    flySoundPending.current = true
    landSoundPending.current = true
    glide.current = null
  }
  const beginReturnRef = useRef(beginReturnFlight)
  beginReturnRef.current = beginReturnFlight

  useLayoutEffect(() => {
    if (!returning || !fromAttack) return
    beginReturnRef.current(trayMustRiseBeforeReturn(lift.current, liftTarget.current))
  }, [returning, fromAttack, team])

  useEffect(() => {
    root.current?.traverse((obj: Object3D) => {
      const mesh = obj as Object3D & { geometry?: { type?: string } }
      if (mesh.geometry?.type === 'PlaneGeometry') obj.raycast = ignoreRaycast
    })
  })

  useEffect(() => {
    const typing = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.isContentEditable || !!target.closest('input, textarea, select, [role="textbox"]'))
    const onKey = (event: KeyboardEvent) => {
      if (flying.current) return
      if (!hovered.current || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (typing(event.target)) return
      if (event.key.toLowerCase() === 'x') {
        event.preventDefault()
        event.stopImmediatePropagation()
        liftTarget.current = toggleTrayLift(liftTarget.current)
        if (liftTarget.current === 0) glide.current = null
        playTrayXSound()
        return
      }
      const key = event.key.toLowerCase()
      if (key === 'q' || key === 'e') {
        const snapped = stepLockedTrayRotation(key === 'e' ? 1 : -1)
        if (snapped != null) {
          event.preventDefault()
          event.stopImmediatePropagation()
          const shown = teamRef.current === 'B' ? mirroredYaw(snapped) : snapped
          yaw.current = shown
          adoptTrayFacing(shown, trayRotationIndex())
          persistRef.current()
          return
        }
      }
      const delta = keyFacingDelta(event.key)
      if (!delta) return
      event.preventDefault()
      event.stopImmediatePropagation()
      yaw.current += delta
      reportTrayYaw(yaw.current)
      persistRef.current()
    }
    const onWheel = (event: WheelEvent) => {
      if (flying.current || !hovered.current || !event.shiftKey) return
      const delta = wheelFacingDelta(event.deltaY)
      if (!delta) return
      event.preventDefault()
      event.stopImmediatePropagation()
      yaw.current += delta
      reportTrayYaw(yaw.current)
      persistRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('wheel', onWheel, { capture: true, passive: false })
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('wheel', onWheel, true)
    }
  }, [])

  useEffect(() => {
    const slide = (clientX: number, clientY: number) => {
      const session = drag.current
      if (!session) return
      const rect = gl.domElement.getBoundingClientRect()
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      plane.current.constant = -(groundY + (body.current?.position.y ?? ATTACK_TRAY_FLOAT_HEIGHT))
      if (!raycaster.ray.intersectPlane(plane.current, hit)) return
      const next = clampTraySlide(hit.x - session.offsetX, hit.z - session.offsetZ)
      const time = performance.now() / 1000
      session.samples.push({ x: next.x, z: next.z, time })
      const cutoff = time - Math.max(TRAY_GESTURE_MEMORY, getTrayMomentum().sampleWindow)
      while (session.samples.length > 2 && session.samples[0]!.time < cutoff) session.samples.shift()
      place.current.x = next.x
      place.current.z = next.z
    }
    const onMove = (event: PointerEvent) => {
      if (!drag.current || event.pointerId !== drag.current.pointerId) return
      slide(event.clientX, event.clientY)
    }
    const end = (event: PointerEvent) => {
      const session = drag.current
      if (!session || event.pointerId !== session.pointerId) return
      slide(event.clientX, event.clientY)
      const floating = liftTarget.current > 0.5
      const now = performance.now() / 1000
      glide.current = floating
        ? planFloatingRelease(session.samples, place.current, getTrayMomentum(), now, yaw.current)
        : null
      drag.current = null
      document.body.style.cursor = 'auto'
      if (!glide.current) persistRef.current()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      if (drag.current) document.body.style.cursor = 'auto'
    }
  }, [camera, gl, groundY, hit, ndc, raycaster])

  useFrame(({ clock }, delta) => {
    const now = performance.now() / 1000
    if (unloading.current) {
      // Keep the home pose fixed, with tray controls locked, until sockets are full.
      if (loadedDice.current?.advanceReturn(now)) {
        loadedDice.current.dispose()
        loadedDice.current = null
        unloading.current = false
        flying.current = false
        onReturnedRef.current?.()
      }
      return
    }
    if (loading.current && flight.current && body.current) {
      if (!loadedDice.current) {
          const sources = attackDiceSources(scene, teamRef.current, pool)
          if (pool && sources.length !== pool.reduce((total, entry) => total + entry.count, 0)) return
          loadedDice.current = new AttackDiceLoading(sources, body.current,
          floatingTrayInterior({ ...DEFAULT_FLOATING_TRAY, ...attackTrayParams(anchorRef.current.glowColor) }), now,
          playAttackDiceLoadingSound)
      }
    }
    // Dice finish rolling inside the moving body after first contact releases it.
    const diceSettled = loadedDice.current?.advance(now) ?? false
    if (fromAttackRef.current && !returningRef.current && !flying.current && !loading.current && diceSettled) {
      if (rollPhase.current === 'loading') publishRollRef.current('ready')
      else if (rollPhase.current === 'rolling') publishRollRef.current('rolled')
    }
    if (loading.current && flight.current) {
      if (!loadedDice.current?.readyToDepart(now)) return
      loading.current = false
      flight.current.started = now
    }
    if (flying.current && flight.current) {
      const t = (now - flight.current.started) / ATTACK_TRAY_FLIGHT_SECONDS
      const frame = attackTrayFlightFrame(
        flight.current.from,
        flight.current.to,
        t,
        groundY,
      )
      if (liftSoundPending.current || flySoundPending.current || landSoundPending.current) {
        const elapsed = t * ATTACK_TRAY_FLIGHT_SECONDS
        const cue = getTraySoundSettings()
        if (liftSoundPending.current && elapsed >= cue.liftStart) {
          liftSoundPending.current = false
          playTrayLiftOffSound()
        }
        const whooshAt = returningFlight.current ? cue.flyBackStart : cue.flyStart
        if (flySoundPending.current && elapsed >= whooshAt) {
          flySoundPending.current = false
          playTrayFlyInSound(returningFlight.current)
        }
        if (landSoundPending.current && t >= ATTACK_TRAY_LOW_DESCENT_START) {
          landSoundPending.current = false
          playTrayLandSound()
        }
      }
      place.current.x = frame.x
      place.current.z = frame.z
      yaw.current = frame.yaw
      root.current?.position.set(frame.x, groundY, frame.z)
      if (body.current) body.current.position.y = frame.bodyY
      if (spin.current) spin.current.rotation.y = frame.yaw
      plane.current.constant = -(groundY + frame.bodyY)
      if (t >= 1) {
        if (returningFlight.current) {
          returningFlight.current = false
          if (loadedDice.current) {
            loadedDice.current.beginReturn(now)
            unloading.current = true
          } else {
            flying.current = false
            onReturnedRef.current?.()
          }
          return
        }
        flying.current = false
        lift.current = 1
        liftTarget.current = 1
        adoptTrayFacing(flight.current.to.yaw, flight.current.index)
        persistRef.current()
      }
      return
    }
    const coast = glide.current
    if (!drag.current && coast) {
      if (liftTarget.current <= 0.5) {
        glide.current = null
        persistRef.current()
      } else {
        const point = trayGlidePoint(coast, performance.now() / 1000)
        const bounded = glideWithinBounds(point, clampTraySlide)
        place.current.x = bounded.place.x
        place.current.z = bounded.place.z
        if (point.done || bounded.blocked) {
          glide.current = null
          persistRef.current()
        }
      }
    }
    const group = root.current
    if (group) {
      group.position.set(place.current.x, groundY, place.current.z)
    }
    const follow = 1 - Math.exp(-Math.min(delta, 0.05) * 7)
    lift.current += (liftTarget.current - lift.current) * follow
    const bob = Math.sin(clock.elapsedTime * 1.35) * ATTACK_TRAY_BOB * lift.current
    const bodyY = ATTACK_TRAY_REST + (ATTACK_TRAY_FLOAT_HEIGHT - ATTACK_TRAY_REST) * lift.current + bob
    if (body.current) body.current.position.y = bodyY
    plane.current.constant = -(groundY + bodyY)
    const posed = consumeTrayPose()
    if (posed != null) yaw.current = posed
    if (spin.current) spin.current.rotation.y = yaw.current
  })

  const onPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0 || flying.current) return
    event.stopPropagation()
    // Claim the press so the table's selection rectangle does not draw under the drag.
    event.nativeEvent.preventDefault()
    event.nativeEvent.stopPropagation()
    glide.current = null
    drag.current = {
      pointerId: event.pointerId,
      offsetX: event.point.x - place.current.x,
      offsetZ: event.point.z - place.current.z,
      samples: [{ x: place.current.x, z: place.current.z, time: performance.now() / 1000 }],
    }
    document.body.style.cursor = 'grabbing'
  }

  return (
    <group
      ref={root}
      name="AttackFloatingTray"
      position={[anchor.x, anchor.y, anchor.z]}
      onPointerDown={onPointerDown}
      onPointerOver={(event) => {
        event.stopPropagation()
        hovered.current = true
        if (!drag.current) document.body.style.cursor = 'grab'
      }}
      onPointerOut={() => {
        hovered.current = false
        if (!drag.current) document.body.style.cursor = 'auto'
      }}
    >
      <group ref={bob}>
        <group ref={spin}>
          <FloatingDiceTray
            params={attackTrayParams(anchor.glowColor)}
            bodyRef={body}
            showGroundCatch
          />
        </group>
      </group>
    </group>
  )
}
