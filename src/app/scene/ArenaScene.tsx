import { ConnectedCombatTrays } from './ConnectedCombatTrays'
import type { TraySlam } from './traySlam'
import type { CombatCommand } from '../../rules/combatExchange'
import { weaponTargets as attackTargets } from '../../rules/weaponTargeting'
import { DiceBoxProvider } from './DiceBoxContext'
import { ScenePerformanceProbe } from './ScenePerformanceProbe'
import { TableLighting } from './lighting/TableLighting'
import { PlayerTableTrays } from './PlayerTableTrays.tsx'
import type { Player } from './tabletopEquipment'
import { TabletopPieces } from './TabletopPieces'
import { CombatEquipmentObserver } from './CombatEquipmentObserver'
import type { CardPlacement } from './tabletopEquipment'
import { Suspense, useCallback, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord, type TeamId } from '../../data'
import {
  canMove,
  deploymentHexes,
  deploymentHighlightColor,
  seatedTeams,
  hexKey,
  hexEquals,
  legalMoves,
  tacticSelections,
  type GameState,
} from '../../rules'
import { emblemsForRevealedTactics } from '../../rules/tacticEmblems'
import type { DeploymentZoneSpec } from './HexBoard'
import { HexBoard } from './HexBoard'
import { AttackTargetMarks, type TargetMarkColor } from './AttackTargetMarks'
import { MovePathOverlay } from './MovePathOverlay'
import { MovementPassageOverlay } from './MovementPassageOverlay'
import { MOVEMENT_ANIMATION } from './movementAnimationTuning'
import { ArenaPerimeter } from './ArenaPerimeter'
import { ArenaTerrain } from './ArenaTerrain'
import { TabletopMotion, type TablePositions } from './tabletopMotion'
import { GladiatorMesh } from './GladiatorMesh'
import type { HammerImpact } from './hammerImpact'
import { canLiftGladiator } from './freePlacement'
import { useGladiatorSlides } from './useGladiatorSlides'
import { useMovementPreview } from './useMovementPreview'
import { FrontLineup } from './FrontLineupView'
import { TacticEmblem } from './TacticEmblem'
import { GLADIATOR_MODELS, gladiatorModelUrl, miniatureBaseRadius, type MiniatureId } from './gladiatorModels'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import type { CardPreview } from './playerBoardLab/LabScene'
import { hexToWorld } from './hexMath'
import type { YawArrival } from './gladiatorFacing'
import { TabletopControls } from './TabletopControls'
import { TableSurface } from './TableSurface'
import { DICE_SIZE_REFERENCE_POS, DiceSizeReference } from './D8SizeComparison'
import { gladiatorsAreAdjacent, isCombatPractice } from './combatPractice'
import { CharacterMats } from './CharacterMats'
import { CombatTurnCards } from './CombatTurnCards'
import { TacticsTableCards } from './TacticsTableCards'
import { teamForPlayer } from './tacticPlacement'
import { DeferredMount } from './DeferredMount'
import { AttackFloatingTray } from './AttackFloatingTray'
import type { AttackTrayRollState } from './attackTrayRoll'
import {
  TableDiceStation,
  type DiceStationState,
} from './TableDiceStation'


import type { TableSheets } from './tableCharacterSheets'
import type { DraftInventory } from '../openingDraft/draftHandoff'

type Props = {
  inventory?: DraftInventory
  hammerImpact?: HammerImpact
  trayPreviewState?: GameState | null
  previewSlam?: TraySlam | null
  onTrayPreviewCommand?: (command: CombatCommand) => void
  onCombatCommand?: (command: CombatCommand) => void
  combatActor?: string | null
  onEquipmentChange?: (cards: readonly CardPlacement[]) => void
  boardResourceState?: GameState
  sheets?: TableSheets
  localPlayer?:Player
  onFineRotate: (angle: number) => void
  onCancel: () => void
  automated?: boolean
  state: GameState
  miniatures?: ArenaMiniatures
  onBoardCards?: (cards: CardPreview[]) => void
  onInspectCard?: (id: string) => void
  onSelect: (id: string) => void
  /** Hovered miniature id for rotate shortcuts (no click required). */
  onHoverGladiator?: (id: string | null) => void
  onClearSelection: () => void
  onPlace: (id: string, hex: HexCoord) => void
  /** Click the white path: step onto its bright destination, from the hex before it. */
  onPathMove?: (hex: HexCoord, enteredFrom: HexCoord) => void
  /** Left-click an enemy beside the aimed hex: step there and aim the attack. */
  onApproachAttack?: (hex: HexCoord, defenderId: string, enteredFrom: HexCoord) => void
  onFreePlace: (id: string, position: { x: number; z: number }, resolved?: TablePositions) => void
  /** Playtest yaw offsets (radians) keyed by gladiator id. */
  yawOffsets: Record<string, number>
  /** Step facing to show before a smooth turn onto an adjacent enemy. */
  yawArrivals?: Record<string, YawArrival>
  /** Stone-top diagnostic: base-color only (no lighting on tiles). */
  stoneUnlit?: boolean
  /** Live dice tray + controls on the table beside the arena. */
  diceStation?: DiceStationState | null
  /** Called when the local player locks an initiation tactic. */
  onTacticLocked?: (tacticId: string) => void
  /** Corner marks on a hex that can be attacked. */
  targetMarkColor?: TargetMarkColor
  /** Legal attack target the player has left-clicked. That hex's marks turn red. */
  aimedDefenderId?: string | null
  /** Miniature under the pointer. A move preview shows white marks only while this enemy is hovered. */
  hoveredGladiatorId?: string | null
  /** Attacker who pressed Attack. The floating tray waits for this. */
  attackTrayAttackerId?: string | null
  /** End attack is carrying the tray back to its board. */
  attackTrayReturning?: boolean
  onAttackTrayReturned?: () => void
  onAttackTrayRollState?: (state: AttackTrayRollState | null) => void
  /** Tray rotation setup keeps the tray on the table so its stops can be posed. */
  trayRotationSetup?: boolean
  /** Light every gladiator's hex in their color, whatever the turn is. */
  showAllColors?: boolean
  /** Sculpt-front lineup. Match miniatures stay off while this is set. */
  frontLineup?: Partial<Record<MiniatureId, number>> | null
}

export function ArenaScene({
  inventory,
  hammerImpact,
  trayPreviewState, previewSlam, onTrayPreviewCommand,
  onCombatCommand, combatActor,
  onEquipmentChange,
  boardResourceState,
  state,
  onFineRotate,
  onCancel,
  automated = false,
  localPlayer = 'D',
  miniatures,
  sheets,
  onBoardCards,
  onInspectCard,
  onSelect,
  onHoverGladiator,
  onClearSelection,
  onPlace,
  onPathMove,
  onApproachAttack,
  onFreePlace,
  yawOffsets,
  yawArrivals,
  stoneUnlit = false,
  diceStation = null,
  onTacticLocked,
  targetMarkColor = 'white',
  aimedDefenderId = null,
  hoveredGladiatorId = null,
  attackTrayAttackerId = null,
  attackTrayReturning = false,
  onAttackTrayReturned,
  onAttackTrayRollState,
  trayRotationSetup = false,
  showAllColors = false,
  frontLineup = null,
}: Props) {
  // Deployment is physical placement. Automated combat must not freeze those pieces.
  const tabletopControl = !automated || state.phase === 'deployment'
  const { slides, rememberPath, isTraveling, traveling } = useGladiatorSlides(state)
  const motion = useMemo(() => new TabletopMotion(Object.fromEntries(state.gladiators.map(g => {
    const [x, , z] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
    return [g.id, tabletopControl ? g.tabletopPosition ?? { x, z } : { x, z }]
  })), Object.fromEntries(state.gladiators.map(g => {
    const miniature = miniatures?.[g.team]
    return [g.id, miniatureBaseRadius(miniature ? GLADIATOR_MODELS[miniature] : gladiatorModelUrl(g))]
  }))), [state.gladiators, tabletopControl, miniatures])
  const faceById = useMemo(() => {
    const map = new Map<string, [number, number] | null>()
    for (const g of state.gladiators) {
      if (g.defeated) {
        map.set(g.id, null)
        continue
      }
      // Face nearest living fighter on the other team
      let best: [number, number] | null = null
      let bestDist = Infinity
      const [x0, , z0] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
      for (const other of state.gladiators) {
        if (other.id === g.id || other.defeated || other.team === g.team) continue
        const [x1, , z1] = hexToWorld(other.position, ARENA_CONFIG.hexSize)
        const d = (x1 - x0) ** 2 + (z1 - z0) ** 2
        if (d < bestDist) {
          bestDist = d
          best = [x1, z1]
        }
      }
      map.set(g.id, best)
    }
    return map
  }, [state.gladiators])
  const tacticEmblemById = useMemo(() => {
    const list = emblemsForRevealedTactics({
      gladiators: state.gladiators,
      firstTeam: state.actingFirst,
      selections: tacticSelections(state),
      activeId: state.activeGladiatorId,
      activatedIds: state.activatedIds,
    })
    return new Map(list.map((emblem) => [emblem.gladiatorId, emblem]))
  }, [state])

  /** Visual-only unified zones; rules/eligibility unchanged. */
  const deploymentZones = useMemo((): DeploymentZoneSpec[] => {
    if (showAllColors) {
      return state.gladiators
        .filter((g) => !g.defeated)
        .map((g) => ({
          color: deploymentHighlightColor(g.team),
          hexes: [g.position],
          occupiedKeys: new Set([hexKey(g.position)]),
          look: 'aura' as const,
        }))
    }
    if (state.phase === 'chooseTactic') {
      const team = teamForPlayer(localPlayer)
      const fighters = state.gladiators.filter(
        (g) => !g.defeated && g.team === team,
      )
      if (fighters.length === 0) return []
      return [
        {
          color: deploymentHighlightColor(team),
          hexes: fighters.map((g) => g.position),
          occupiedKeys: new Set(fighters.map((g) => hexKey(g.position))),
          look: 'aura' as const,
        },
      ]
    }
    if (state.phase === 'chooseOrder' && state.initiativeWinner) {
      const team = state.initiativeWinner
      const fighters = state.gladiators.filter(
        (g) => !g.defeated && g.team === team,
      )
      if (fighters.length === 0) return []
      return [
        {
          color: deploymentHighlightColor(team),
          hexes: fighters.map((g) => g.position),
          occupiedKeys: new Set(fighters.map((g) => hexKey(g.position))),
          look: 'aura' as const,
        },
      ]
    }
    if (state.phase === 'activation' && state.activeGladiatorId) {
      const active = state.gladiators.find(
        (g) => g.id === state.activeGladiatorId && !g.defeated,
      )
      if (!active) return []
      const zones: DeploymentZoneSpec[] = [
        {
          color: deploymentHighlightColor(active.team),
          hexes: [active.position],
          occupiedKeys: new Set([hexKey(active.position)]),
          look: 'aura' as const,
        },
      ]
      const byTeam = new Map<TeamId, HexCoord[]>()
      for (const target of attackTargets(state, active.id)) {
        const list = byTeam.get(target.team) ?? []
        list.push(target.position)
        byTeam.set(target.team, list)
      }
      for (const [team, hexes] of byTeam) {
        zones.push({
          color: deploymentHighlightColor(team),
          hexes,
          occupiedKeys: new Set(hexes.map(hexKey)),
          strength: 0.9,
          look: 'aura',
        })
      }
      return zones
    }
    if (state.phase !== 'deployment') return []
    const seated = seatedTeams(state.gladiators)
    const zones: DeploymentZoneSpec[] = []
    const west = seated.filter((_, index) => index % 2 === 0)
    const east = seated.filter((_, index) => index % 2 === 1)
    const pushGate = (sideTeams: TeamId[]) => {
      if (sideTeams.length === 0) return
      const lead = sideTeams[0]!
      const hexes = deploymentHexes(lead, undefined, undefined, seated)
      const zoneKeys = new Set(hexes.map(hexKey))
      const occupants = state.gladiators.filter(
        (g) =>
          !g.defeated &&
          sideTeams.includes(g.team) &&
          zoneKeys.has(hexKey(g.position)),
      )
      zones.push({
        color: deploymentHighlightColor(lead),
        hexes,
        occupiedKeys: new Set(occupants.map((g) => hexKey(g.position))),
        look: 'zone',
      })
    }
    pushGate(west)
    pushGate(east)
    return zones
  }, [state, localPlayer, showAllColors])

  const attackMarks = useMemo(() => {
    if (state.phase !== 'activation' || !state.activeGladiatorId) return null
    const attacker = state.gladiators.find((g) => g.id === state.activeGladiatorId)
    if (!attacker) return null
    const targets = attackTargets(state, attacker.id)
    if (targets.length === 0) return null
    const aimed = targets.find((g) => g.id === aimedDefenderId)
    return {
      open: targets.filter((g) => g.id !== aimed?.id).map((g) => g.position),
      aimed: aimed ? [aimed.position] : [],
    }
  }, [state, aimedDefenderId])
  const combatTrayState = state.pendingAttack ? state : trayPreviewState ?? state
  const previewingTrays = !!trayPreviewState && !state.pendingAttack
  const attackTray = (() => {
    const trayId = attackTrayAttackerId
      ?? (trayRotationSetup
        ? state.activeGladiatorId ?? state.gladiators.find((g) => !g.defeated)?.id ?? null
        : null)
    if (!trayId) return null
    const attacker = state.gladiators.find((g) => g.id === trayId)
    if (!attacker) return null
    const [hexX, , hexZ] = hexToWorld(attacker.position, ARENA_CONFIG.hexSize)
    return {
      id: attacker.id,
      team: attacker.team,
      x: attacker.tabletopPosition?.x ?? hexX,
      z: attacker.tabletopPosition?.z ?? hexZ,
    }
  })()
  const attackableIds = useMemo(() => {
    if (state.phase !== 'activation' || !state.activeGladiatorId) return new Set<string>()
    return new Set(attackTargets(state, state.activeGladiatorId).map((g) => g.id))
  }, [state])

  const hideMovementHexes = isCombatPractice(state) && gladiatorsAreAdjacent(state)
  const moverId =
    !traveling &&
    !hideMovementHexes &&
    state.phase === 'activation' &&
    state.activeGladiatorId &&
    (state.selectedId === state.activeGladiatorId || !state.playtest.freeMovement) &&
    (state.playtest.combatPractice || state.playtest.freeMovement || state.actingTeam === localPlayer) &&
    canMove(state, state.activeGladiatorId)
      ? state.activeGladiatorId
      : null
  const { moveTrail, hoverHex, pathForClick, isTracing } = useMovementPreview(state, moverId)
  const onHexHover = useCallback(
    (hex: HexCoord) => {
      if (!moverId) return
      const mover = state.gladiators.find((g) => g.id === moverId)
      const hovered = state.gladiators.find((g) => g.id === hoveredGladiatorId)
      if (mover && hovered && !hovered.defeated && hovered.team !== mover.team) return
      hoverHex(hex)
    },
    [hoveredGladiatorId, moverId, state, hoverHex],
  )
  const previewTargets = useMemo(() => {
    if (!moverId || moveTrail.length < 2) return []
    const destination = moveTrail[moveTrail.length - 1]!
    const mover = state.gladiators.find((g) => g.id === moverId)
    if (!mover || hexEquals(mover.position, destination)) return []
    const standing = new Set(attackTargets(state, moverId).map((g) => g.id))
    return attackTargets(state, moverId, destination).filter((g) => !standing.has(g.id))
  }, [moverId, moveTrail, state])
  const shownZones = useMemo(() => {
    if (previewTargets.length === 0) return deploymentZones
    const byTeam = new Map<TeamId, HexCoord[]>()
    for (const target of previewTargets) {
      const list = byTeam.get(target.team) ?? []
      list.push(target.position)
      byTeam.set(target.team, list)
    }
    const extra: DeploymentZoneSpec[] = []
    for (const [team, hexes] of byTeam) {
      extra.push({
        color: deploymentHighlightColor(team),
        hexes,
        occupiedKeys: new Set(hexes.map(hexKey)),
        strength: 0.9,
        look: 'aura',
      })
    }
    return [...deploymentZones, ...extra]
  }, [deploymentZones, previewTargets])
  const hoveredPreview = previewTargets.find((g) => g.id === hoveredGladiatorId) ?? null
  const selectGladiator = useCallback((id: string) => {
    const destination = moveTrail[moveTrail.length - 1]
    const enteredFrom = moveTrail[moveTrail.length - 2]
    if (destination && enteredFrom && onApproachAttack && previewTargets.some((g) => g.id === id)) {
      if (!moverId || !rememberPath(moverId, moveTrail)) return
      onApproachAttack(destination, id, enteredFrom)
      return
    }
    onSelect(id)
  }, [moveTrail, moverId, onApproachAttack, onSelect, previewTargets, rememberPath])

  const closeCam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cam') === 'close'
  const wallCam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cam') === 'wall'
  const wallOverview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cam') === 'wall-overview'
  const wallJoint =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cam') === 'wall-joint'
  const gateView = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('cam') : null
  const gateSide = gateView === 'gate-east' ? 1 : gateView === 'gate-west' ? -1 : 0
  const sheetSide = gateView === 'sheet-a' ? -1 : gateView === 'sheet' || gateView === 'sheet-b' ? 1 : 0
  const sheetEnd = gateView === 'sheet-c' ? -1 : gateView === 'sheet-d' ? 1 : 0
  const diceSizeView = gateView === 'dice-size'
  const tableView = gateView === 'table'

  return (
    <Canvas
      shadows
      // Cap DPR — full devicePixelRatio × walls/shadows is a sustained playtest killer.
      dpr={[1, 1.5]}
      camera={{
        position: diceSizeView ? [DICE_SIZE_REFERENCE_POS.x - 7.2, 11, DICE_SIZE_REFERENCE_POS.z + 0.8] : tableView ? [0, 33, 23] : sheetEnd ? [0, 5.6, 15 * sheetEnd] : sheetSide ? [15 * sheetSide, 5.6, -0.8] : gateSide ? [1.4 * gateSide, 3.9, 3 * gateSide] : wallJoint ? [-2, 2.5, -4.9] : wallOverview ? [0, 10, 0] : wallCam ? [-1.4, 3, -1.4] : closeCam ? [2.2, 2.4, 2.8] : [20, 35, 25],
        fov: wallOverview ? 45 : closeCam ? 35 : 40,
        near: 0.1,
        far: 100,
      }}
      onPointerMissed={onClearSelection}
      style={{ width: '100%', height: '100%', display: 'block' }}
      gl={{
        toneMapping: THREE.ACESFilmicToneMapping,
        // Slightly dimmer overall presentation; preserve the warm light rig.
        toneMappingExposure: 0.98,
        powerPreference: 'high-performance',
      }}
    >
      {new URLSearchParams(window.location.search).get('perf') === '1' && <ScenePerformanceProbe/>}
      <color attach="background" args={['#2a241c']} />
      {/* Warm sun + neutral fill — maps stay white-tint */}
      <TableLighting stoneUnlit={stoneUnlit}/>

      <DiceBoxProvider enabled={!automated}><TabletopPieces enabled={!automated && !state.pendingAttack && !previewingTrays} localPlayer={localPlayer}>
      <CombatEquipmentObserver onChange={onEquipmentChange}/>
      <TableSurface />
      {/*
        Critical path starts immediately: hex floor + miniatures (per-model Suspense
        inside GladiatorMesh). Do NOT timer-defer mats/dice — that made TTI feel worse
        by adding empty wait and stacking bandwidth fights after artificial delays.
      */}
      <Suspense fallback={null}>
        <HexBoard
          legalHexes={
            traveling || state.phase === 'deployment' || state.playtest.freeMovement
              ? []
              : automated && state.activeGladiatorId
                ? legalMoves(state, state.activeGladiatorId)
                : []
          }
          zones={shownZones}
          onHexHover={moverId ? onHexHover : undefined}
          onHexClick={(hex) => {
            if (state.phase === 'deployment') {
              const id =
                state.selectedId ??
                state.gladiators.find(
                  (g) =>
                    !g.defeated &&
                    !state.deploymentConfirmed.includes(g.team),
                )?.id
              if (id) onPlace(id, hex)
              return
            }
            if (state.phase === 'activation' && state.activeGladiatorId && moverId) {
              if (isTraveling(state.activeGladiatorId)) return
              const path = pathForClick(state.activeGladiatorId, hex)
              if (isTracing() && (!path || path.length < 2)) return
              if (path && path.length > 1 && !rememberPath(state.activeGladiatorId, path)) return
              if (onPathMove && path && path.length > 1 && hexEquals(path[path.length - 1]!, hex)) {
                onPathMove(hex, path[path.length - 2]!)
              } else {
                onPlace(state.activeGladiatorId, hex)
              }
            }
          }}
          unlit={stoneUnlit}
        />
        {attackMarks && attackMarks.open.length > 0 && (
          <AttackTargetMarks hexes={attackMarks.open} color={targetMarkColor} />
        )}
        {attackMarks && attackMarks.aimed.length > 0 && (
          <AttackTargetMarks hexes={attackMarks.aimed} color="red" />
        )}
        {hoveredPreview && (
          <AttackTargetMarks hexes={[hoveredPreview.position]} color={targetMarkColor} />
        )}
        <MovePathOverlay
          hexes={hideMovementHexes || traveling ? [] : moveTrail.slice(1)}
          strength={MOVEMENT_ANIMATION.previewStrength}
          onHover={moverId ? onHexHover : undefined}
          onClick={
            !traveling && onPathMove && moveTrail.length > 1
              ? () => {
                if (!moverId || !rememberPath(moverId, moveTrail)) return
                onPathMove(moveTrail[moveTrail.length - 1]!, moveTrail[moveTrail.length - 2]!)
              }
              : undefined
          }
        />
        {Object.entries(slides).map(([id, slide]) => (
          <MovementPassageOverlay key={`${id}:${slide.token}`} slide={slide}
            previewHexes={moverId ? moveTrail : []} />
        ))}
      </Suspense>
      <Suspense fallback={null}><ArenaTerrain unlit={stoneUnlit} /></Suspense>
      {frontLineup && (
        <FrontLineup yaw={frontLineup} onHover={onHoverGladiator ?? (() => {})} />
      )}
      {!frontLineup && state.gladiators.map((g) => {
        const tacticEmblem = tacticEmblemById.get(g.id)
        return (
        <GladiatorMesh
          key={g.id}
          gladiator={g}
          hammerImpact={hammerImpact}
          slide={slides[g.id]}
          emblem={
            tacticEmblem && !g.defeated ? (
              <TacticEmblem emblem={tacticEmblem} team={g.team} />
            ) : null
          }
          miniature={miniatures?.[g.team]}
          selected={state.selectedId === g.id}
          onSelect={selectGladiator}
          onHover={onHoverGladiator}
          motion={tabletopControl && canLiftGladiator(state, g.id) ? motion : undefined}
          onPlace={onFreePlace}
          worldPosition={tabletopControl ? g.tabletopPosition : undefined}
          allowDrag={
            tabletopControl &&
            canLiftGladiator(state, g.id) &&
            !state.playtest.freeMovement &&
            !attackableIds.has(g.id) &&
            !previewTargets.some((target) => target.id === g.id) &&
            !(
              state.phase === 'activation' &&
              g.id === state.activeGladiatorId &&
              state.hasMoved
            )
          }
          faceWorld={automated ? faceById.get(g.id) ?? null : null}
          yawOffset={yawOffsets[g.id] ?? 0}
          yawArrival={yawArrivals?.[g.id] ?? null}
        />
        )
      })}
      {/* No Suspense here — CharacterMats isolates per-board shell Suspense so one
          mat cannot blank the others, and card sheets never remount limestone boards. */}
      <CharacterMats inventory={inventory} sheets={sheets} miniatures={miniatures} onCards={onBoardCards} onInspect={onInspectCard} resourceState={boardResourceState ?? state}/>
      <Suspense fallback={null}><CombatTurnCards/></Suspense>
      {(!automated || state.phase === 'chooseTactic') && !state.playtest.freeMovement && (
        <Suspense fallback={null}>
          <TacticsTableCards
            localPlayer={localPlayer}
            state={state}
            onLocked={onTacticLocked}
          />
        </Suspense>
      )}
      {attackTray && !combatTrayState.pendingAttack?.exchange && (
        <AttackFloatingTray
          pool={state.pendingAttack?.pool}
          key={attackTray.id}
          fromAttack={attackTrayAttackerId != null}
          returning={attackTrayReturning}
          onReturned={onAttackTrayReturned}
          onRollState={onAttackTrayRollState}
          team={attackTray.team}
          gladiatorX={attackTray.x}
          gladiatorZ={attackTray.z}
        />
      )}
      {combatTrayState.pendingAttack?.exchange && onCombatCommand && <ConnectedCombatTrays state={combatTrayState}
        slam={previewingTrays ? previewSlam : null}
        canControl={previewingTrays || !combatActor || state.gladiators.find(g => g.id === (state.pendingAttack!.exchange!.stage === 'attack' ? state.pendingAttack!.attackerId : state.pendingAttack!.defenderId))?.team === combatActor}
        onCommand={previewingTrays ? onTrayPreviewCommand! : onCombatCommand}/>}
      <PlayerTableTrays awayTeams={combatTrayState.pendingAttack?.exchange ? combatTrayState.gladiators.filter(g => [combatTrayState.pendingAttack!.attackerId, combatTrayState.pendingAttack!.defenderId].includes(g.id)).map(g => g.team) : []} awayTeam={attackTrayAttackerId != null ? attackTray?.team ?? null : null} />
      <Suspense fallback={null}>{automated && diceStation && <TableDiceStation station={diceStation} />}</Suspense>
      <DiceSizeReference/>
      {/*
        Perimeter GLB is preloaded at module import. Two-frame DeferredMount lets
        hex/board claim first paint; far ring mounts warm. Near detail attaches
        only when the camera approaches (see CompleteArenaPerimeter).
      */}
      <DeferredMount delayMs={0}>
        <Suspense fallback={null}><ArenaPerimeter unlit={stoneUnlit} /></Suspense>
      </DeferredMount>

      <TabletopControls onFineRotate={onFineRotate} onCancel={onCancel}/>
      <OrbitControls
        makeDefault
        enablePan
        // Left button belongs to pieces; camera orbit uses the right button.
        mouseButtons={{
          LEFT: undefined,
          MIDDLE: THREE.MOUSE.PAN,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
        // Pan in the ground plane (Y-up), not screen-space tilt.
        screenSpacePanning={false}
        panSpeed={1.1}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.4}
        minDistance={closeCam || wallCam || wallOverview || wallJoint || gateSide || sheetSide || sheetEnd ? 1.2 : 6}
        maxDistance={50}
        target={diceSizeView ? [DICE_SIZE_REFERENCE_POS.x, 0, DICE_SIZE_REFERENCE_POS.z] : tableView ? [0, 0, 0] : sheetEnd ? [0, 0, 10.8 * sheetEnd] : sheetSide ? [10.8 * sheetSide, 0, -0.8] : gateSide ? [8.1 * gateSide, 1, 0] : wallJoint ? [-6.3, 0.65, -5.2] : wallOverview ? [-5.3, 0.4, -5.3] : wallCam ? [-5.63, 0.55, -5.63] : closeCam ? [1.2, 0.05, 0] : [0, 0, 0]}
      />
      </TabletopPieces></DiceBoxProvider>
    </Canvas>
  )
}
