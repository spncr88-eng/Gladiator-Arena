import { Suspense, useEffect, useMemo, useRef } from 'react'
import { weaponAttackDefinition } from '../../data/weaponAttacks'
import { SeatedInventoryDie } from './blackPlayerBoard/SeatedInventoryDie'
import { boardSlot } from './tabletopSlots'
import { Html } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Group, Mesh, Object3D, Plane, Vector3 } from 'three'
import type { GameState } from '../../rules'
import { createRng } from '../../rules/rng'
import type { CombatCommand, CombatExchange } from '../../rules/combatExchange'
import { combatTrayLiftFraction, combatTrayReturnRiseMs } from '../../rules/combatTrayLift'
import { CombatTrayMotion } from './combatTrayMotion'
import type { TraySlam } from './traySlam'
import { TraySlamImpact } from './TraySlamImpact'
import { useRoom } from '../multiplayer/client'
import { FloatingDiceTray, DEFAULT_FLOATING_TRAY, floatingTrayInterior, glowHexForGladiator } from '../dice/floatingTray'
import { AttackDiceLoading, attackDiceSources } from './attackDiceLoading'
import { attackTrayParams, ATTACK_TRAY_FLOAT_HEIGHT, ATTACK_TRAY_REST, ATTACK_TRAY_BOB } from './attackTrayHover'
import { attackTrayAnchor } from './attackTrayHover'
import { homeTrayFlightPose, combatTrayArrivalFrame, trayApproachTiming, type TrayFlightPose } from './attackTrayFlight'
import { createDiceLoadingSound, playAttackDiceLoadingSound } from './attackDiceLoadingSound'
import { getTraySoundSettings, playTrayLiftOffSound, playTrayXSound, playTrayLandSound, prepareTrayReturnSound, playTrayReturnSoundSynced, prepareTrayIncomingSound, playTrayIncomingSoundSynced } from './trayFlySound'
import { playTrayJoinSound, prepareTrayJoinSound } from './trayJoinSound'
import { playTrayDetachSound, prepareTrayDetachSound } from './trayDetachSound'
import { getTrayJoinOffset } from './trayJoinSettings'
import { pieceOutline } from './pieceOutline'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import { COMBAT_TRAY_LANDING_MS } from '../../data/combatTiming'
import { combatTrayHomeTiming, combatTrayReturnFrame } from './combatTrayReturn'
import { useCombatTrayKeys } from './useCombatTrayKeys'
import { getTrayMomentum } from './trayGlide'
import { startCombatTrayDrag, moveCombatTrayDrag, releaseCombatTrayDrag, type CombatTrayDrag } from './combatTrayDrag'

export function ConnectedCombatTrays({ state, canControl, onCommand, slam }: {
  slam?: TraySlam | null
  state: GameState; canControl: boolean; onCommand: (command: CombatCommand) => void
}) {
  const pending = state.pendingAttack!, exchange = pending.exchange!
  const motion = useMemo(() => new CombatTrayMotion(), [pending.id])
  // Sample once for both halves so the trays meet and lower in sync.
  const frameTime = useRef(0)
  useFrame(() => { frameTime.current = Date.now() }, -1)
  const room = useRoom(), broadcast = room.active && pending.id >= 0
  useEffect(() => { motion.acknowledge(exchange) }, [motion, exchange])
  useEffect(() => { motion.reset() }, [motion, exchange.stage, exchange.lift?.at, canControl])
  useCombatTrayKeys(exchange, pending.id, canControl, command => {
    motion.flush(exchange, pending.id, Date.now(), onCommand)
    onCommand(command)
  }, () => motion.poseAt(exchange, Date.now()))
  const fighters = [pending.attackerId, pending.defenderId].map(id => state.gladiators.find(g => g.id === id)!)
  const attackerBoard = CHARACTER_MAT_PLACEMENTS[fighters[0].team as MatPlayer]
  const defenderBoard = CHARACTER_MAT_PLACEMENTS[fighters[1].team as MatPlayer]
  // Local +Z faces the attacker's board, so each tray meets on its long edge
  // while remaining on its owner's side of the shared center.
  const alignmentYaw = attackerBoard && defenderBoard
    ? Math.atan2(attackerBoard.x - defenderBoard.x, attackerBoard.z - defenderBoard.z) : 0
  return <group name="ConnectedCombatTrays">
    {slam && exchange.stage === 'preparing' && <TraySlamImpact slam={slam}/>}
    {fighters.map((fighter, index) => <CombatTray key={`${pending.id}:${index}`} state={state} index={index}
      slam={slam} exchange={exchange} motion={motion} frameTime={frameTime} broadcast={broadcast} alignmentYaw={alignmentYaw} team={fighter.team} canControl={canControl} onCommand={onCommand}/>) }
  </group>
}

function CombatTray({ state, index, exchange, motion, frameTime, broadcast, alignmentYaw, team, canControl, onCommand, slam }: {
  slam?: TraySlam | null
  state: GameState; index: number; exchange: CombatExchange; team: import('../../data').TeamId;
  alignmentYaw: number; canControl: boolean; onCommand: (command: CombatCommand) => void
  motion: CombatTrayMotion; frameTime: { readonly current: number }; broadcast: boolean
}) {
  const { scene, controls, gl } = useThree()
  const root = useRef<Group>(null), body = useRef<Group>(null), loader = useRef<AttackDiceLoading | null>(null)
  const label = useRef<Group>(null), liftSoundAt = useRef<number | null>(null), detached = useRef(false)
  const tripStart = useRef<number | null>(null), returning = useRef<number | null>(null), returnFrom = useRef<TrayFlightPose | null>(null)
  const liftedOff = useRef(false), flew = useRef(false), joined = useRef(false)
  const cancelIncomingSound = useRef<(() => void) | null>(null)
  const landedHome = useRef(false), cancelReturnSound = useRef<(() => void) | null>(null)
  const lastEvent = useRef(-1), outline = useRef<(() => void)[]>([]), highlighted = useRef(''), hover = useRef<(() => void) | null>(null)
  const drag = useRef<CombatTrayDrag | null>(null)
  const dragHeight = useRef(0)
  const pending = state.pendingAttack!, dice = index === 0 ? exchange.attackDice : exchange.armorDice
  const showResults = index === 0 ? exchange.events.length > 0 : exchange.armorRolled
  const abilityDice = useRef<Group>(null)
  const fixedPool = index === 0 && Array.isArray(weaponAttackDefinition(pending.abilityId)?.dice)
  const params = useMemo(() => ({ ...DEFAULT_FLOATING_TRAY, ...attackTrayParams(glowHexForGladiator(team)), floatHeight: 0 }), [team])
  const interior = useMemo(() => floatingTrayInterior(params), [params])
  const tileY = attackTrayAnchor(team, 0, 0).y
  const home = homeTrayFlightPose(team, tileY)!
  const otherTeam = state.gladiators.find(g => g.id === (index === 0 ? pending.defenderId : pending.attackerId))?.team
  const otherHome = useMemo(() => otherTeam && homeTrayFlightPose(otherTeam, tileY), [otherTeam, tileY])
  const side = index === 0 ? 1 : -1
  // The trays park beside the boards. Use the actual parking positions to check for crossing paths.
  const homeAxis = otherHome ? Math.atan2(side * (home.x - otherHome.x), side * (home.z - otherHome.z)) : alignmentYaw
  const offset = side * params.depth / 2
  const paired = (height = ATTACK_TRAY_FLOAT_HEIGHT, at = Date.now()): TrayFlightPose => {
    const pose = motion.poseAt(exchange, at), yaw = alignmentYaw + pose.yaw
    return { x: pose.x + Math.sin(yaw) * offset, z: pose.z + Math.cos(yaw) * offset, yaw, bodyY: height }
  }
  const heightAt = (at: number) => ATTACK_TRAY_REST + (ATTACK_TRAY_FLOAT_HEIGHT - ATTACK_TRAY_REST) * combatTrayLiftFraction(exchange.lift, at)
  // Start the original half-second hover only after the trays have docked.
  const hoverStart = useRef(exchange.stage === 'preparing' && !slam && exchange.lift?.lowered
    ? exchange.lift.at - 500 : exchange.startedAt + 3300)
  const setPose = (pose: TrayFlightPose) => {
    const at = frameTime.current, hoveringFor = Math.max(0, (at - hoverStart.current) / 1000)
    // One shared phase keeps the seam level. Ease in after docking and out on departure.
    const fadeIn = Math.min(1, hoveringFor)
    const fadeOut = exchange.returningAt === undefined ? 1 : Math.max(0, 1 - (at - exchange.returningAt) / 250)
    const bob = Math.sin(hoveringFor * 1.35) * ATTACK_TRAY_BOB * .5
      * fadeIn * fadeOut * combatTrayLiftFraction(exchange.lift, at)
    root.current!.position.set(pose.x, tileY, pose.z); root.current!.rotation.y = pose.yaw
    body.current!.position.y = pose.bodyY + bob; root.current!.updateWorldMatrix(true, true)
    if (label.current) label.current.position.y = pose.bodyY + bob + .1
  }
  useEffect(() => () => {
    cancelIncomingSound.current?.()
    cancelReturnSound.current?.()
    hover.current?.(); outline.current.forEach(dispose => dispose()); loader.current?.dispose()
    gl.domElement.style.cursor = ''
    if (controls && 'enabled' in controls) controls.enabled = true
  }, [controls, gl])
  useEffect(() => {
    if (index === 0) { prepareTrayReturnSound(); prepareTrayIncomingSound(); prepareTrayJoinSound(); prepareTrayDetachSound() }
  }, [index])
  useEffect(() => {
    if (!drag.current) return
    drag.current = null
    if (controls && 'enabled' in controls) controls.enabled = true
  }, [exchange.lift?.at, exchange.stage, exchange.events.length, exchange.pose.yaw, canControl, controls])
  useFrame(() => {
    if (!root.current || !body.current) return
    const now = frameTime.current / 1000
    if (slam && exchange.stage !== 'returning') setPose(paired(heightAt(now * 1000) + slam.heights[index]))
    if (!loader.current) {
      if (!slam) setPose(home)
      const pool = dice.map(d => ({ color: d.color, count: 1 }))
      const sources = attackDiceSources(scene, team, pool, index === 1, abilityDice.current?.children)
      if (sources.length !== dice.length) return
      tripStart.current = exchange.startedAt / 1000
      const diceSound = slam ? createDiceLoadingSound() : playAttackDiceLoadingSound
      loader.current = new AttackDiceLoading(sources, body.current, interior, tripStart.current, diceSound,
        createRng(pending.id * 7 + index).next, slam?.heights[index], slam ? home : undefined)
      slam?.includeDice(index, loader.current.loadingMs)
      loader.current.copies.forEach((copy, i) => copy.traverse(object => {
        object.userData.combatDieId = dice[i].id
        if (object instanceof Mesh) object.raycast = Mesh.prototype.raycast
      }))
    }
    const loaded = loader.current
    const elapsed = now - tripStart.current!
    if (exchange.stage === 'returning') {
      const riseSeconds = combatTrayReturnRiseMs(exchange.lift, exchange.returningAt!) / 1000
      if (returning.current === null) {
        returning.current = exchange.returningAt! / 1000
        returnFrom.current = paired(heightAt(exchange.returningAt!), exchange.returningAt!)
        if (index === 0) {
          if (riseSeconds > 0 && now - returning.current < 0.3) playTrayXSound()
          const peakAt = riseSeconds + combatTrayHomeTiming(returnFrom.current.yaw, homeAxis).peak
          cancelReturnSound.current = playTrayReturnSoundSynced(peakAt - (now - returning.current))
        }
        hover.current?.(); hover.current = null; outline.current.forEach(dispose => dispose()); outline.current = []
      }
      const flightStarted = returning.current + riseSeconds
      const returningElapsed = now - flightStarted
      if (returningElapsed < 0) {
        const progress = Math.max(0, Math.min(1, (now - returning.current) / riseSeconds))
        const smooth = progress * progress * (3 - 2 * progress)
        setPose({ ...returnFrom.current!, bodyY: returnFrom.current!.bodyY + (ATTACK_TRAY_FLOAT_HEIGHT - returnFrom.current!.bodyY) * smooth })
        return
      }
      if (!detached.current) {
        detached.current = true
        if (index === 0 && returningElapsed < 0.3) playTrayDetachSound()
      }
      const timing = combatTrayHomeTiming(returnFrom.current!.yaw, homeAxis)
      const landingElapsed = returningElapsed - timing.landing
      if (index === 0 && !landedHome.current && landingElapsed >= 0) {
        landedHome.current = true
        if (landingElapsed < 0.3) playTrayLandSound(COMBAT_TRAY_LANDING_MS)
      }
      setPose(combatTrayReturnFrame({ ...returnFrom.current!, bodyY: ATTACK_TRAY_FLOAT_HEIGHT }, home, side, homeAxis, params.width, params.depth, returningElapsed, tileY))
      if (returningElapsed >= timing.unload) {
        loaded.beginReturn(flightStarted + timing.unload)
        loaded.advanceReturn(now)
      }
      return
    }
    if (exchange.lift && (!slam || exchange.lift.at !== exchange.startedAt) && now * 1000 >= exchange.lift.at && liftSoundAt.current !== exchange.lift.at) {
      liftSoundAt.current = exchange.lift.at
      if (index === 0 && now * 1000 - exchange.lift.at < 300) playTrayXSound(exchange.lift.durationMs)
    }
    if (slam) {
      loaded.advanceSlam(slam, index)
      return
    }
    const flightElapsed = elapsed - 1.7
    // Both trays launch together, so play one shared cue after the dice load.
    if (index === 0 && !liftedOff.current && flightElapsed >= 0) {
      const delay = flightElapsed - getTraySoundSettings().liftStart
      if (delay >= 0) {
        liftedOff.current = true
        if (delay < 0.3) playTrayLiftOffSound()
      }
    }
    const target = paired(heightAt(frameTime.current), frameTime.current)
    const partner = pending.abilityId === 'tray-preview' ? undefined : otherHome
    const timing = trayApproachTiming(target.yaw, partner ? homeAxis : target.yaw)
    if (!flew.current && flightElapsed >= 0) {
      flew.current = true
      if (index === 0) cancelIncomingSound.current = playTrayIncomingSoundSynced(timing.peak - flightElapsed)
    }
    const joinSoundAt = timing.lockAt + getTrayJoinOffset()
    if (!joined.current && flightElapsed >= joinSoundAt) {
      joined.current = true
      if (index === 0 && flightElapsed < joinSoundAt + 0.3) playTrayJoinSound()
    }
    loaded.advance(now)
    const flight = flightElapsed / timing.seconds
    if (flight < 0) setPose(home)
    else if (flight < 1) setPose(combatTrayArrivalFrame(home, target, flight, tileY, side, partner))
    else setPose(target)
    const ids = index === 0 ? exchange.selection?.eligibleIds ?? [] : []
    const key = ids.join(',')
    if (highlighted.current !== key) {
      outline.current.forEach(dispose => dispose()); outline.current = []
      highlighted.current = key
      loaded.copies.forEach((copy, i) => { if (ids.includes(dice[i].id)) outline.current.push(pieceOutline(copy)) })
    }
    if (!exchange.selection && hover.current) { hover.current(); hover.current = null; gl.domElement.style.cursor = '' }
    if (elapsed < 3.3 || loaded.rolling) return
    const event = exchange.events.find(event => event.side === (index === 0 ? 'attack' : 'armor') && event.sequence > lastEvent.current)
    if (event) {
      const indices = event.ids.map(id => dice.findIndex(d => d.id === id))
      if (loaded.rollSelected(event.at / 1000, indices, createRng(event.seed).next, event.results)) lastEvent.current = event.sequence
    }

  })
  const selectedDie = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    let object: Object3D | null = event.object
    while (object) { if (object.userData.combatDieId) return object.userData.combatDieId as string; object = object.parent }
    return null
  }
  const selecting = canControl && index === 0 && !!exchange.selection
  const active = (exchange.stage === 'attack' && index === 0) || (exchange.stage === 'defense' && index === 1)
  const movable = canControl && exchange.stage === 'attack' && !exchange.events.length
  // Keep the grab plane fixed so levitation cannot create horizontal drag or release velocity.
  const dragPlane = () => new Plane(new Vector3(0, 1, 0), -(drag.current ? dragHeight.current : tileY + (body.current?.position.y ?? ATTACK_TRAY_FLOAT_HEIGHT)))
  const endDrag = (event: ThreeEvent<PointerEvent>, coast: boolean) => {
    const session = drag.current
    if (!session || session.pointerId !== event.pointerId) return
    if (movable && motion.dragging) {
      const now = Date.now() / 1000
      const point = coast ? event.ray.intersectPlane(dragPlane(), new Vector3()) : null
      if (point) moveCombatTrayDrag(session, point, now)
      else session.samples.push({ ...session.pose, time: now })
      const glide = coast ? releaseCombatTrayDrag(session, !exchange.lift?.lowered, getTrayMomentum(), now, alignmentYaw) : null
      motion.release(session.pose, glide, pending.id, now * 1000, onCommand)
    }
    drag.current = null
    ;(event.target as HTMLElement).releasePointerCapture(event.pointerId)
    if (controls && 'enabled' in controls) controls.enabled = true
  }
  const tray = <group ref={root} position={[home.x, tileY, home.z]} rotation={[0, home.yaw, 0]}
    onClick={event => {
      event.stopPropagation()
      const dieId = selectedDie(event)
      if (selecting && dieId && exchange.selection!.eligibleIds.includes(dieId)) onCommand({ type: 'select-die', attackId: pending.id, dieId })
    }}
    onPointerDown={event => {
      event.stopPropagation()
      if (!movable || event.button !== 0 || Date.now() < exchange.busyUntil) return
      const point = event.ray.intersectPlane(dragPlane(), new Vector3())
      if (!point) return
      const pose = motion.poseAt(exchange, Date.now())
      dragHeight.current = tileY + (body.current?.position.y ?? ATTACK_TRAY_FLOAT_HEIGHT)
      drag.current = startCombatTrayDrag(event.pointerId, point, pose, Date.now() / 1000)
      motion.begin(pose, pending.id, Date.now(), onCommand);
      (event.target as HTMLElement).setPointerCapture(event.pointerId)
      if (controls && 'enabled' in controls) controls.enabled = false
    }}
    onPointerMove={event => {
      event.stopPropagation()
      if (drag.current && motion.dragging && movable && drag.current.pointerId === event.pointerId) {
        const point = event.ray.intersectPlane(dragPlane(), new Vector3())
        if (point) {
          const now = Date.now()
          motion.move(moveCombatTrayDrag(drag.current, point, now / 1000), pending.id, now, broadcast, onCommand)
        }
      } else if (selecting) {
        hover.current?.(); hover.current = null
        const id = selectedDie(event), i = dice.findIndex(d => d.id === id)
        if (i >= 0 && exchange.selection!.eligibleIds.includes(id!)) {
          const copy = loader.current?.copies[i]
          if (copy) hover.current = pieceOutline(copy)
          gl.domElement.style.cursor = 'pointer'
        }
      }
    }}
    onPointerUp={event => endDrag(event, true)}
    onPointerCancel={event => endDrag(event, false)}
    onLostPointerCapture={event => endDrag(event, false)}
    onPointerOut={() => { hover.current?.(); hover.current = null; gl.domElement.style.cursor = '' }}>
    <FloatingDiceTray bodyRef={body} params={{ ...params, glowIntensity: active ? 1 : .4, underglowIntensity: active ? .7 : .25 }} showGroundCatch={false}/>
    {showResults && exchange.stage !== 'preparing' && exchange.stage !== 'returning' && <group ref={label} position={[0, ATTACK_TRAY_FLOAT_HEIGHT + .1, side * (params.depth / 2 + .18)]}><Html center style={{ pointerEvents: 'none', width: 76, textAlign: 'center', whiteSpace: 'normal', color: active ? '#ffe8aa' : '#d3ccbd', background: '#171411dd', border: '1px solid #77613a', borderRadius: 5, padding: '3px 4px', fontSize: 10 }}>
      {index === 0 ? 'Attack results' : 'Armor results'}
    </Html></group>}
  </group>
  if (!fixedPool) return tray
  // Test abilities can require more dice than the equipped weapon supplies.
  // Keep their fallback sockets at the board, independent of the moving tray.
  return <>{tray}
    <Suspense fallback={null}>
      <group ref={abilityDice} visible={false}>
        {dice.map((die, slot) => {
          const track = die.color === 'red' ? 'power' : 'attack'
          const seat = boardSlot(team as MatPlayer, `die:${track}:${slot}`)!
          return <group key={die.id} position={[seat.x, seat.y, seat.z]} rotation={[0, seat.yaw, 0]} scale={ARENA_BOARD_SCALE}
            userData={{ attackTrayDie: { team, track: 'ability', color: die.color } }}>
            <SeatedInventoryDie id={die.color} index={slot}/>
          </group>
        })}
      </group>
    </Suspense>
  </>
}
