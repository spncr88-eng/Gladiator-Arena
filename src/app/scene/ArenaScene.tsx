import { DiceBoxProvider } from './DiceBoxContext'
import { MovableDiceBox } from './MovableDiceBox'
import type { Player } from './tabletopEquipment'
import { TabletopPieces } from './TabletopPieces'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord, type TeamId } from '../../data'
import {
  attackTargets,
  canMove,
  deploymentHexes,
  deploymentHighlightColor,
  seatedTeams,
  hexKey,
  isTeamDeploymentConfirmed,
  legalMoves,
  movePreviewPath,
  tacticSelections,
  type GameState,
} from '../../rules'
import { emblemsForRevealedTactics } from '../../rules/tacticEmblems'
import type { DeploymentZoneSpec } from './HexBoard'
import { HexBoard } from './HexBoard'
import { AttackTargetMarks, type TargetMarkColor } from './AttackTargetMarks'
import { MovePathOverlay } from './MovePathOverlay'
import { ArenaPerimeter } from './ArenaPerimeter'
import { ArenaTerrain } from './ArenaTerrain'
import { TabletopMotion, type TablePositions } from './tabletopMotion'
import { GladiatorMesh } from './GladiatorMesh'
import { TacticEmblem } from './TacticEmblem'
import { GLADIATOR_MODELS, gladiatorModelUrl, miniatureBaseRadius } from './gladiatorModels'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import type { CardPreview } from './playerBoardLab/LabScene'
import { hexToWorld } from './hexMath'
import { TabletopControls } from './TabletopControls'
import { TableSurface } from './TableSurface'
import { DiceSizeReference } from './D8SizeComparison'
import { CharacterMats } from './CharacterMats'
import { CombatTurnCards } from './CombatTurnCards'
import { TacticsTableCards } from './TacticsTableCards'
import { teamForPlayer } from './tacticPlacement'
import { DeferredMount } from './DeferredMount'
import {
  TableDiceStation,
  type DiceStationState,
} from './TableDiceStation'


import type { TableSheets } from './tableCharacterSheets'

type Props = {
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
  /** Click the white path: step onto its bright destination hex. */
  onPathMove?: (hex: HexCoord) => void
  onFreePlace: (id: string, position: { x: number; z: number }, resolved?: TablePositions) => void
  /** Playtest yaw offsets (radians) keyed by gladiator id. */
  yawOffsets: Record<string, number>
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
  /** Light every gladiator's hex in their color, whatever the turn is. */
  showAllColors?: boolean
}

export function ArenaScene({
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
  onFreePlace,
  yawOffsets,
  stoneUnlit = false,
  diceStation = null,
  onTacticLocked,
  targetMarkColor = 'white',
  aimedDefenderId = null,
  showAllColors = false,
}: Props) {
  // Deployment is physical placement. Automated combat must not freeze those pieces.
  const tabletopControl = !automated || state.phase === 'deployment'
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
  const attackableIds = useMemo(() => {
    if (state.phase !== 'activation' || !state.activeGladiatorId) return new Set<string>()
    return new Set(attackTargets(state, state.activeGladiatorId).map((g) => g.id))
  }, [state])

  const moverId =
    state.phase === 'activation' &&
    state.activeGladiatorId &&
    state.selectedId === state.activeGladiatorId &&
    canMove(state, state.activeGladiatorId)
      ? state.activeGladiatorId
      : null
  const moverHex = hexKey(
    state.gladiators.find((g) => g.id === moverId)?.position ?? { q: 0, r: 0 },
  )
  const [moveTrail, setMoveTrail] = useState<HexCoord[]>([])
  useEffect(() => {
    setMoveTrail([])
  }, [moverId, moverHex])
  const onHexHover = useCallback(
    (hex: HexCoord) => {
      if (!moverId) return
      const path = movePreviewPath(state, moverId, hex)
      if (path) setMoveTrail(path)
    },
    [moverId, state],
  )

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
        position: diceSizeView ? [-18, 11, 3] : tableView ? [0, 33, 23] : sheetEnd ? [0, 5.6, 15 * sheetEnd] : sheetSide ? [15 * sheetSide, 5.6, -0.8] : gateSide ? [1.4 * gateSide, 3.9, 3 * gateSide] : wallJoint ? [-2, 2.5, -4.9] : wallOverview ? [0, 10, 0] : wallCam ? [-1.4, 3, -1.4] : closeCam ? [2.2, 2.4, 2.8] : [20, 35, 25],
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
      <color attach="background" args={['#2a241c']} />
      {/* Warm sun + neutral fill — maps stay white-tint */}
      <ambientLight intensity={stoneUnlit ? 0 : 0.8} color="#f4f0e8" />
      <directionalLight
        castShadow={!stoneUnlit}
        position={[10, 18, 7]}
        intensity={stoneUnlit ? 0 : 1.7}
        color="#ffd9a3"
        // 2048 keeps playtest shadow quality; 3072 × wall casters crushed frame time.
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.025}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-18, 18, 18, -18, 0.5, 50]}
        />
      </directionalLight>
      <hemisphereLight
        args={['#edf1f7', '#7a6a56', stoneUnlit ? 0 : 0.5]}
      />
      {!stoneUnlit && (
        <directionalLight
          position={[-7, 9, -5]}
          intensity={0.35}
          color="#e4eaf2"
        />
      )}

      <DiceBoxProvider enabled={!automated}><TabletopPieces enabled={!automated} localPlayer={localPlayer}>
      <TableSurface />
      {/*
        Critical path starts immediately: hex floor + miniatures (per-model Suspense
        inside GladiatorMesh). Do NOT timer-defer mats/dice — that made TTI feel worse
        by adding empty wait and stacking bandwidth fights after artificial delays.
      */}
      <Suspense fallback={null}>
        <HexBoard
          legalHexes={
            state.phase === 'deployment'
              ? []
              : automated && state.activeGladiatorId
                ? legalMoves(state, state.activeGladiatorId)
                : []
          }
          zones={deploymentZones}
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
            if (automated && state.activeGladiatorId) {
              onPlace(state.activeGladiatorId, hex)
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
        <MovePathOverlay
          hexes={moveTrail.slice(1)}
          onClick={
            onPathMove && moveTrail.length > 1
              ? () => onPathMove(moveTrail[moveTrail.length - 1]!)
              : undefined
          }
        />
      </Suspense>
      <Suspense fallback={null}><ArenaTerrain unlit={stoneUnlit} /></Suspense>
      {state.gladiators.map((g) => {
        const tacticEmblem = tacticEmblemById.get(g.id)
        return (
        <GladiatorMesh
          key={g.id}
          gladiator={g}
          emblem={
            tacticEmblem && !g.defeated ? (
              <TacticEmblem emblem={tacticEmblem} team={g.team} />
            ) : null
          }
          miniature={miniatures?.[g.team]}
          selected={state.selectedId === g.id}
          onSelect={onSelect}
          onHover={onHoverGladiator}
          motion={tabletopControl ? motion : undefined}
          onPlace={onFreePlace}
          worldPosition={tabletopControl ? g.tabletopPosition : undefined}
          allowDrag={
            tabletopControl &&
            !attackableIds.has(g.id) &&
            !(
              state.phase === 'activation' &&
              g.id === state.activeGladiatorId &&
              state.hasMoved
            ) &&
            !(
              state.phase === 'deployment' &&
              state.deploymentConfirmed.includes(g.team)
            )
          }
          faceWorld={automated ? faceById.get(g.id) ?? null : null}
          yawOffset={yawOffsets[g.id] ?? 0}
        />
        )
      })}
      {/* No Suspense here — CharacterMats isolates per-board shell Suspense so one
          mat cannot blank the others, and card sheets never remount limestone boards. */}
      <CharacterMats sheets={sheets} miniatures={miniatures} onCards={onBoardCards} onInspect={onInspectCard}/>
      <Suspense fallback={null}><CombatTurnCards/></Suspense>
      {(!automated || state.phase === 'chooseTactic') && (
        <Suspense fallback={null}>
          <TacticsTableCards
            localPlayer={localPlayer}
            state={state}
            onLocked={onTacticLocked}
          />
        </Suspense>
      )}
      <Suspense fallback={null}>{automated ? diceStation && <TableDiceStation station={diceStation} /> : <MovableDiceBox/>}</Suspense>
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
        target={diceSizeView ? [-10.8, 0, 2.2] : tableView ? [0, 0, 0] : sheetEnd ? [0, 0, 10.8 * sheetEnd] : sheetSide ? [10.8 * sheetSide, 0, -0.8] : gateSide ? [8.1 * gateSide, 1, 0] : wallJoint ? [-6.3, 0.65, -5.2] : wallOverview ? [-5.3, 0.4, -5.3] : wallCam ? [-5.63, 0.55, -5.63] : closeCam ? [1.2, 0.05, 0] : [0, 0, 0]}
      />
      </TabletopPieces></DiceBoxProvider>
    </Canvas>
  )
}
