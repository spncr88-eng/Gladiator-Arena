import { useTrayPreview } from './useTrayPreview'
import { HammerImpactPanel } from './ui/HammerImpactPanel'
import { applySelectedCardHealth } from '../rules/cardHealth'
import { CombatExchangeChrome } from './ui/gameChrome/CombatExchangeChrome'
import { GladiatorCombatPanels } from './ui/gameChrome/GladiatorCombatPanels'
import {useRoom, useSharedState} from './multiplayer/client'
import { draftMatch, draftSheets, type DraftInventory } from './openingDraft/draftHandoff'
import { PhaseFlowChrome } from './ui/gameChrome/PhaseFlowChrome'
import { attackResourceSheets } from './weaponAttackAdapter'
import { beginNextRound } from '../rules/turn'
import { keyFacingDelta } from './scene/facingTurn'
import { attackFaceUpdate, useBoardGladiatorFacing, type EnteredFromStep, type YawArrival } from './scene/gladiatorFacing'
import { colorForTeam, playerGladiator, teamForPlayer } from './scene/tacticPlacement'
import { PLAYER_COLORS, playerForColor, type PlayerColor } from './scene/tabletopEquipment'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import './App.css'
import { applyPlayIntent, chooseActivationOrder, commitFreePlacement, lockInitiationTactic, moveActiveGladiator, passActivation, resumeAutomation, adjustManualResource, type PlayMode } from './playMode'
import { useWeaponAttackFlow } from './useWeaponAttackFlow'
import { weaponTargets as attackTargets } from '../rules/weaponTargeting'
import { useAttackDeclaration } from './useAttackDeclaration'
import { useLocalCombatPlayer } from './useLocalCombatPlayer'
import type { TablePositions } from './scene/tabletopMotion'
import { useProgress } from '@react-three/drei'
import {
  TEAM_COLOR_NAMES,
  TEAM_COLORS,
  TEAM_IDS,
  type GoldDistributionId,
  type HexCoord,
  type RedDistributionId,
  type TeamId,
} from '../data'
import {
  clampPlayerCount,
  createChooseTacticState,
  createDeploymentState,
  createInitialState,
  createMatchRng,
  getSelectedGladiator,
  type GameState,
  type Intent,
  type Rng,
} from '../rules'
import { useDeploymentPlacementSound } from './ui/deploymentPlacementSound'
import { PhaseTestMenu } from './ui/PhaseTestMenu'
import { LightingControls } from './ui/LightingControls'
import { isMovementSandbox, moveInSandbox, selectMovementGladiator } from './scene/movementSandbox'
import { createMovementPhaseState } from './matchPhaseJump'
import { combatPracticeSheets, createCombatPracticeState, isCombatPractice, moveInCombat, selectCombatGladiator } from './scene/combatPractice'

/** Step the acting gladiator onto a hex. The same state comes back when the step is illegal. */
function stepActiveGladiator(state: GameState, hex: HexCoord, rng: Rng): GameState {
  if (isCombatPractice(state) && state.activeGladiatorId) {
    return moveInCombat(state, state.activeGladiatorId, hex)
  }
  if (isMovementSandbox(state) && state.activeGladiatorId) {
    return moveInSandbox(state, state.activeGladiatorId, hex)
  }
  const moved = moveActiveGladiator(state, hex, rng)
  return moved.ok ? moved.state : state
}

const PLAYER_COUNT_KEY = 'arena-player-count-v1'
const MATCH_TEAMS_KEY = 'arena-match-teams-v1'

function readPlayerCount(): number {
  try {
    const raw = localStorage.getItem(PLAYER_COUNT_KEY)
    if (raw == null || raw === '') return clampPlayerCount()
    const count = Number(raw)
    return Number.isInteger(count) ? clampPlayerCount(count) : clampPlayerCount()
  } catch {
    return clampPlayerCount()
  }
}

function rememberPlayerCount(count: number) {
  try { localStorage.setItem(PLAYER_COUNT_KEY, String(clampPlayerCount(count))) } catch { /* session still updates */ }
}

function orderedTeams(selected: readonly TeamId[]): TeamId[] {
  return TEAM_IDS.filter((team) => selected.includes(team))
}

function readMatchTeams(): TeamId[] {
  try {
    const raw = localStorage.getItem(MATCH_TEAMS_KEY)
    if (raw != null && raw !== '') {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const teams = orderedTeams(parsed.filter((value): value is TeamId =>
          TEAM_IDS.includes(value as TeamId),
        ))
        if (teams.length >= 2) return teams
      }
    }
  } catch { /* fall through to player count */ }
  return TEAM_IDS.slice(0, readPlayerCount())
}

function rememberMatchTeams(teams: readonly TeamId[]): TeamId[] {
  const seated = orderedTeams(teams)
  const next = seated.length >= 2 ? seated : TEAM_IDS.slice(0, 2)
  rememberPlayerCount(next.length)
  try { localStorage.setItem(MATCH_TEAMS_KEY, JSON.stringify(next)) } catch { /* session still updates */ }
  return next
}

function matchForTeams(teams: readonly TeamId[], playtest?: GameState['playtest']): GameState {
  const seated = rememberMatchTeams(teams)
  const params = new URLSearchParams(window.location.search)
  if (params.get('movement') === '1' || params.get('test') === 'movement') {
    return createMovementPhaseState(playtest, seated.length, seated)
  }
  if (
    params.get('initiation') === '1' ||
    params.get('test') === 'initiation' ||
    params.get('test') === 'chooseTactic'
  ) {
    return createChooseTacticState(playtest, seated.length, seated)
  }
  if (params.get('deployment') === '1' || params.get('test') === 'deployment') {
    return createDeploymentState(playtest, seated.length, seated)
  }
  return createInitialState(seated.length, seated)
}
import { HideMenuButton } from './ui/menuChrome'
import { useMenuChrome } from './ui/menuChromeContext'
import {
  CollapseSideColButton,
  ShowSideColButton,
} from './ui/sideColChrome'
import { useSideColChrome } from './ui/sideColChromeContext'
import { ArenaScene } from './scene/ArenaScene'
import { ArenaMiniaturePicker, type ArenaMiniatures } from './scene/ArenaMiniaturePicker'
import { miniatureId } from './scene/gladiatorModels'
import type { CardPreview } from './scene/playerBoardLab/LabScene'
import type { DiceStationState } from './scene/TableDiceStation'
import { SelectionPanel } from './ui/SelectionPanel'
import { RosterPanel } from './ui/RosterPanel'
import { TurnPanel } from './ui/TurnPanel'
import { CombatLog } from './ui/CombatLog'
import { CombatPanel } from './ui/CombatPanel'
import { DiceTray } from './ui/DiceTray'
import { PlaytestPanel } from './ui/PlaytestPanel'
import { DeploymentPanel } from './ui/DeploymentPanel'
import { WeaponAttackChrome } from './ui/gameChrome/WeaponAttackChrome'
import { PerfectGuardResponse } from './ui/gameChrome/PerfectGuardResponse'
import { AttackRollChrome } from './ui/gameChrome/AttackRollChrome'
import type { AttackTrayRollState } from './scene/attackTrayRoll'
import { clearAttackTrayPlace } from './scene/attackTrayMemory'
import { isTraySetupOpen, subscribeTrayRotation } from './scene/trayRotation'
import { DeployConfirmChrome } from './ui/gameChrome/DeployConfirmChrome'
import { PowerDiceBox } from './ui/PowerDiceBox'
import { BackgroundMusic } from './ui/BackgroundMusic'
import { prepareCardSound } from './dice/cardSound'

import { tableSheets, selectedTableSheets, type TableSheets } from './scene/tableCharacterSheets'
import { CharacterSheet } from './scene/playerBoardLab/CharacterSheetPanel'
import { sanitizeSettings, type Settings } from './scene/playerBoardLab/layout'
import { characterSheet } from './scene/playerBoardLab/characterSheet'
import { CATALOG } from './scene/playerBoardLab/componentCatalog'

function LoadingStatus() {
  const { active, progress, item, errors } = useProgress()
  return active || errors.length ? <p role="status" style={{position:'absolute',left:16,bottom:16,zIndex:2,background:'#211e18',padding:12,color:'#ead5a7'}}>Loading tabletop {Math.round(progress)}% · {item.split('/').pop()}{errors.length ? ` · ${errors.join(', ')}` : ''}</p> : null
}
function fighterOnTeam(state: GameState, team: GameState['gladiators'][number]['team']) {
  return state.gladiators.find((g) => g.team === team && !g.defeated) ?? null
}

function OrderChoiceBanner({
  state,
  color,
  onChoose,
}: {
  state: GameState
  color: PlayerColor
  onChoose: (actFirst: boolean) => void
}) {
  const winner = state.initiativeWinner
  if (!winner) return null
  const fighter = fighterOnTeam(state, winner)
  const mine = teamForPlayer(playerForColor(color)) === winner
  const name = fighter?.name ?? `Team ${winner}`
  return (
    <div className="match-setup-banner match-setup-banner--actions" role="status">
      <p>
        {mine
          ? 'You have won initiative. Choose first or second.'
          : `${name} won initiative and is choosing first or second.`}
      </p>
      {mine && (
        <div>
          <button type="button" onClick={() => onChoose(true)}>Go first</button>
          <button type="button" onClick={() => onChoose(false)}>Go second</button>
        </div>
      )}
    </div>
  )
}

export default function App({ openingInventory }: { openingInventory?: DraftInventory } = {}) {
  const room = useRoom()
  const [inventory] = useSharedState<DraftInventory | undefined>('draftInventory', openingInventory)
  useEffect(prepareCardSound, [])
  const { collapsed } = useMenuChrome()
  const { collapsed: sideColCollapsed } = useSideColChrome()
  const [boardCards, setBoardCards] = useState<CardPreview[]>([])
  const [inspectCard, setInspectCard] = useState<string | null>(null)
  const [miniatures, setMiniatures] = useSharedState<ArenaMiniatures>('miniatures',() => {
    let saved: Partial<ArenaMiniatures> = {}
    try { saved = JSON.parse(localStorage.getItem('arena-miniatures-v1') ?? '{}') ?? {} } catch { /* use defaults */ }
    const query = new URLSearchParams(window.location.search)
    return {
      A: openingInventory?.A?.gladiator ?? miniatureId(query.get('miniatureA') ?? '') ?? miniatureId(String(saved.A ?? '')) ?? 'felix',
      B: miniatureId(query.get('miniatureB') ?? '') ?? miniatureId(String(saved.B ?? '')) ?? 'cassius',
      C: miniatureId(query.get('miniatureC') ?? '') ?? miniatureId(String(saved.C ?? '')) ?? 'livia',
      D: openingInventory?.D?.gladiator ?? miniatureId(query.get('miniatureD') ?? '') ?? miniatureId(String(saved.D ?? '')) ?? 'brutus',
      E: miniatureId(query.get('miniatureE') ?? '') ?? miniatureId(String(saved.E ?? '')) ?? 'talon',
      F: miniatureId(query.get('miniatureF') ?? '') ?? miniatureId(String(saved.F ?? '')) ?? 'titus',
      G: miniatureId(query.get('miniatureG') ?? '') ?? miniatureId(String(saved.G ?? '')) ?? 'decimus',
      H: miniatureId(query.get('miniatureH') ?? '') ?? miniatureId(String(saved.H ?? '')) ?? 'varro',
      I: miniatureId(query.get('miniatureI') ?? '') ?? miniatureId(String(saved.I ?? '')) ?? 'felix',
    }
  })
  const chooseMiniatures = (value: ArenaMiniatures) => {
    setMiniatures(value)
    try { localStorage.setItem('arena-miniatures-v1', JSON.stringify(value)) } catch { /* session selection still works */ }
  }
  const beforePractice = useRef<TableSheets | null>(null)
  const [sheets, setSheets] = useSharedState<TableSheets>('sheets',() => {
    if (openingInventory) return draftSheets(openingInventory)
    try { return tableSheets(JSON.parse(localStorage.getItem('arena-character-sheets-v1') ?? '{}')) } catch { return tableSheets() }
  })
  const [sheetPlayer, setSheetPlayer] = useState<keyof TableSheets>('A')
  const liveSheets = useMemo(() => selectedTableSheets(sheets, miniatures), [sheets, miniatures])
  const changeSheet = (patch: Partial<Settings>) => {
    const next = { ...sheets, [sheetPlayer]: sanitizeSettings('hero', { ...liveSheets[sheetPlayer], ...patch }) }
    setSheets(next)
    if (beforePractice.current) return
    try { localStorage.setItem('arena-character-sheets-v1', JSON.stringify(next)) } catch { /* keep session */ }
  }
  const [toolsOpen, setToolsOpen] = useState(false)
  const [playerColor,setPlayerColor]=useState<PlayerColor>(()=>{if(openingInventory)return 'green';try{return PLAYER_COLORS[playerForColor(localStorage.getItem('arena-player-color-v1')??'green')]}catch{return 'green'}})
  const chooseColor=useCallback((color:PlayerColor)=>{setPlayerColor(color);try{localStorage.setItem('arena-player-color-v1',color)}catch{/* Keep session selection. */}},[])
  const [mode, setMode] = useSharedState<PlayMode>('mode',new URLSearchParams(location.search).get('combat') === '1' ? 'combat' : 'board')
  const [initialRng] = useState(() => createMatchRng(Date.now() % 0x100000000))
  const rngRef = useRef<Rng>(initialRng)
  const [state, setState] = useSharedState<GameState>('game',() => {
    if (openingInventory) {
      rememberMatchTeams(['D', 'A'])
      return draftMatch(openingInventory)
    }
    const seated = readMatchTeams()
    const params = new URLSearchParams(window.location.search)
    if (params.get('combat') === '1') return createCombatPracticeState(undefined, seated.length, seated)
    if (params.get('movement') === '1' || params.get('test') === 'movement') {
      return createMovementPhaseState(undefined, seated.length, seated)
    }
    if (
      params.get('initiation') === '1' ||
      params.get('test') === 'initiation' ||
      params.get('test') === 'chooseTactic'
    ) {
      return createChooseTacticState(undefined, seated.length, seated)
    }
    if (params.get('deployment') === '1' || params.get('test') === 'deployment') {
      return createDeploymentState(undefined, seated.length, seated)
    }
    return createInitialState(seated.length, seated)
  })
  useEffect(() => {
    if (applySelectedCardHealth(state, miniatures) !== state) setState(previous => applySelectedCardHealth(previous, miniatures))
  }, [miniatures, state, setState])
  /** Board-mode selection stays local so grabbing a miniature does not POST the full game cell. */
  const [boardSelectedId, setBoardSelectedId] = useState<string | null>(null)
  /** Legal attack target whose corner marks are red. */
  const [aimedDefenderId, setAimedDefenderId] = useState<string | null>(null)
  /** Attacker whose floating tray is out. Set when Attack is pressed, not when a target is clicked. */
  const [attackTrayAttackerId, setAttackTrayAttackerId] = useState<string | null>(null)
  const [attackTrayReturning, setAttackTrayReturning] = useState(false)
  const [attackTrayRollState, setAttackTrayRollState] = useState<AttackTrayRollState | null>(null)
  const localControl = useLocalCombatPlayer(state, setState, team => {
    const color = colorForTeam(team)
    if (color) chooseColor(color)
    if (state.phase !== 'activation') setBoardSelectedId(state.gladiators.find(g => g.team === team)?.id ?? null)
  })
  useEffect(() => {
    const color = room.active ? room.seat === 0 ? 'green' : 'red' : null
    if (color && color !== playerColor) chooseColor(color)
  }, [room.active, room.seat, playerColor, chooseColor])
  useEffect(() => {
    const color = localControl.enabled && localControl.fighter ? colorForTeam(localControl.fighter.team) : null
    if (color && color !== playerColor) chooseColor(color)
  }, [localControl.enabled, localControl.fighter, playerColor, chooseColor])
  const weaponAttacks = useWeaponAttackFlow({ state, setState, sheets: liveSheets, setSheets, rng: rngRef.current, onTrayState: setAttackTrayRollState, localActor: localControl.enabled ? localControl.actor : playerForColor(playerColor) })
  const syncEquipment = weaponAttacks.syncEquipment
  useAttackDeclaration(state, aimedDefenderId, weaponAttacks.actor, weaponAttacks.command)
  const trayPreview = useTrayPreview(weaponAttacks.combatState)
  const dismissAttackTray = (reset = false, practice?: GameState) => {
    trayPreview.reset()
    if (practice) {
      beforePractice.current ??= sheets
      setSheets(combatPracticeSheets(sheets, practice))
      setState(practice)
    } else if (reset && beforePractice.current) {
      setSheets(beforePractice.current)
      beforePractice.current = null
    } else if (reset) weaponAttacks.reset()
    else if (!weaponAttacks.finish()) return
    setAttackTrayReturning(false)
    setAttackTrayAttackerId(null)
    setAimedDefenderId(null)
  }
  const trayRotationSetup = useSyncExternalStore(subscribeTrayRotation, isTraySetupOpen)
  const attackTrayPhase = useRef<GameState['phase'] | null>(null)
  useEffect(() => {
    if (!attackTrayAttackerId) {
      attackTrayPhase.current = null
      return
    }
    if (attackTrayPhase.current == null) {
      attackTrayPhase.current = state.phase
      return
    }
    if (state.phase !== attackTrayPhase.current) setAttackTrayAttackerId(null)
  }, [state.phase, attackTrayAttackerId])
  /** Pointer-over miniature for Q/E and Shift+wheel rotate (hover wins; no click). */
  const hoveredGladiatorId = useRef<string | null>(null)
  const [hoveredGladiator, setHoveredGladiator] = useState<string | null>(null)
  const onHoverGladiator = useCallback((id: string | null) => {
    hoveredGladiatorId.current = id
    setHoveredGladiator((current) => (current === id ? current : id))
  }, [])
  /** Playtest miniature yaw offsets (radians) by gladiator id. */
  const [yawOffsets, setYawOffsets] = useSharedState<Record<string, number>>('yaw',{})
  const enteredFromRef = useRef<EnteredFromStep | null>(null)
  useBoardGladiatorFacing(state, mode === 'board' || mode === 'combat', yawOffsets, setYawOffsets, enteredFromRef)
  const [attackArrivals, setAttackArrivals] = useState<Record<string, YawArrival>>({})
  const attackTurn = useRef(0)
  const [diceStation, setDiceStation] = useState<DiceStationState | null>(null)
  const onDiceStationChange = useCallback((station: DiceStationState) => {
    setDiceStation(station)
  }, [])
  /** `?stoneUnlit=1` — base-color verify for original stone tops. */
  const stoneUnlit =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('stoneUnlit') === '1'

  const dispatch = useCallback((intent: Intent) => {
    setState((s) => {
      const result = applyPlayIntent(s, mode, intent, rngRef.current)
      return result.ok ? (intent.type === 'move' ? { ...result.state, gladiators: result.state.gladiators.map(g => g.id === intent.gladiatorId ? { ...g, tabletopPosition: undefined } : g) } : result.state) : s
    })
  }, [mode, setState])

  const onSelect = useCallback((id: string) => {
    if (localControl.enabled && (state.pendingAttack || state.attackDeclaration)) {
      localControl.select(id)
      return
    }
    if (state.pendingAttack) return
    if (isCombatPractice(state)) {
      if (
        !attackTrayAttackerId &&
        state.activeGladiatorId &&
        attackTargets(state, state.activeGladiatorId).some((g) => g.id === id)
      ) {
        setAimedDefenderId(current => current === id ? null : id)
        return
      }
      if (attackTrayAttackerId) return
      setAimedDefenderId(null)
      setBoardSelectedId(id)
      if (localControl.enabled) localControl.select(id)
      else setState((s) => selectCombatGladiator(s, id))
      return
    }
    if (state.playtest.freeMovement) {
      setBoardSelectedId(id)
      setState((s) => selectMovementGladiator(s, id))
      return
    }
    if (
      state.phase === 'activation' &&
      state.activeGladiatorId &&
      attackTargets(weaponAttacks.combatState, state.activeGladiatorId).some((g) => g.id === id)
    ) {
      setAimedDefenderId(current => current === id ? null : id)
      setAttackTrayAttackerId(null)
      return
    }
    setAimedDefenderId(null)
    const gladiator = state.gladiators.find((g) => g.id === id)
    const seat = gladiator && !gladiator.defeated ? colorForTeam(gladiator.team) : null
    if (seat) chooseColor(seat)
    if (mode === 'board') { setBoardSelectedId(id); return }
    setState(s => s.selectedId === id ? s : { ...s, selectedId: id })
  }, [mode, state, attackTrayAttackerId, localControl, chooseColor, setState, weaponAttacks.combatState])
  const onClearSelection = useCallback(() => {
    if (state.pendingAttack) return
    if (localControl.enabled && state.attackDeclaration) {
      if (weaponAttacks.command({ type: 'cancel-target', declarationId: state.attackDeclaration.id })) setAimedDefenderId(null)
      return
    }
    setAimedDefenderId(null)
    if (isCombatPractice(state)) {
      setBoardSelectedId(null)
      setState((s) => (isCombatPractice(s) ? { ...s, selectedId: null, activeGladiatorId: null } : s))
      return
    }
    if (state.playtest.freeMovement) {
      setBoardSelectedId(null)
      setState((s) => (isMovementSandbox(s) ? { ...s, selectedId: null, activeGladiatorId: null } : s))
      return
    }
    if (mode === 'board') { setBoardSelectedId(null); return }
    dispatch({ type: 'select', id: null })
  }, [mode, dispatch, state.playtest.freeMovement, state, localControl.enabled, weaponAttacks.command, setState])
  const viewState = mode === 'board' && state.phase !== 'activation' ? { ...weaponAttacks.combatState, selectedId: boardSelectedId } : weaponAttacks.combatState
  const declaredTargetId = state.attackDeclaration?.attackerId === state.activeGladiatorId ? state.attackDeclaration?.defenderId : null
  const aimedTargetId =
    state.phase === 'activation' &&
    state.activeGladiatorId &&
    attackTargets(state, state.activeGladiatorId).some((g) => g.id === declaredTargetId)
      ? declaredTargetId
      : null
  const aimedAttacker = aimedTargetId
    ? state.gladiators.find((g) => g.id === state.activeGladiatorId) ?? null
    : null
  useEffect(() => {
    if (aimedDefenderId && (!state.activeGladiatorId || !attackTargets(state, state.activeGladiatorId).some(g => g.id === aimedDefenderId))) setAimedDefenderId(null)
  }, [aimedDefenderId, state])
  const combatTrayGladiator = attackTrayAttackerId
    ? state.gladiators.find((g) => g.id === attackTrayAttackerId) ?? null
    : null

  // Stable playtest count handlers — PowerDiceBox publishes a table station
  // into App state; inline lambdas here previously caused an update loop.
  const onRedCount = useCallback(
    (n: number) => dispatch({ type: 'setRedDiceCount', count: n }),
    [dispatch],
  )
  const onBlueCount = useCallback(
    (n: number) => dispatch({ type: 'setBlueDiceCount', count: n }),
    [dispatch],
  )
  const onBlackCount = useCallback(
    (n: number) => dispatch({ type: 'setBlackDiceCount', count: n }),
    [dispatch],
  )
  const onGreenCount = useCallback(
    (n: number) => dispatch({ type: 'setGreenDiceCount', count: n }),
    [dispatch],
  )
  const onWoodCount = useCallback(
    (n: number) => dispatch({ type: 'setWoodDiceCount', count: n }),
    [dispatch],
  )
  const onBronzeCount = useCallback(
    (n: number) => dispatch({ type: 'setBronzeDiceCount', count: n }),
    [dispatch],
  )
  const onSilverCount = useCallback(
    (n: number) => dispatch({ type: 'setSilverDiceCount', count: n }),
    [dispatch],
  )
  const onGoldCount = useCallback(
    (n: number) => dispatch({ type: 'setGoldDiceCount', count: n }),
    [dispatch],
  )
  const onGoldDistribution = useCallback(
    (d: GoldDistributionId) =>
      dispatch({ type: 'setGoldDistribution', distribution: d }),
    [dispatch],
  )

  const markDeploymentPlacementSound = useDeploymentPlacementSound()

  const onApproachAttack = useCallback((hex: HexCoord, defenderId: string, enteredFrom: HexCoord) => {
    if (state.attackDeclaration || state.pendingAttack) return
    const moverId = state.activeGladiatorId
    if (moverId) enteredFromRef.current = { id: moverId, to: { ...hex }, from: { ...enteredFrom } }
    setState((current) => {
      if (!current.playtest.combatPractice && !current.playtest.freeMovement && current.actingTeam !== playerForColor(playerColor)) return current
      const equipped = syncEquipment(current)
      const next = stepActiveGladiator(equipped, hex, rngRef.current)
      if (next === equipped) {
        enteredFromRef.current = null
        return current
      }
      const attackerId = next.activeGladiatorId
      if (attackerId && attackTargets(next, attackerId).some((g) => g.id === defenderId)) {
        setAimedDefenderId(defenderId)
      }
      return next
    })
  }, [state.activeGladiatorId, state.attackDeclaration, state.pendingAttack, setState, playerColor, syncEquipment])

  const onPlace = useCallback((id: string, hex: HexCoord) => {
    setState((s) => {
      if (isCombatPractice(s)) {
        if (s.attackDeclaration) return s
        const moved = moveInCombat(s, id, hex)
        if (moved !== s) {
          setAimedDefenderId(null)
        }
        return moved
      }
      if (isMovementSandbox(s)) {
        const moved = moveInSandbox(s, id, hex)
        return moved
      }
      // Deployment is a drag-or-click placement, including while automated combat is on.
      if (s.phase === 'activation' && s.actingTeam !== playerForColor(playerColor)) return s
      const intentType = s.phase === 'activation' ? 'move' : 'place'
      const result = applyPlayIntent(syncEquipment(s), mode, { type: intentType, gladiatorId: id, to: hex }, rngRef.current)
      if (!result.ok) return s
      if (intentType !== 'move') {
        if (s.phase === 'deployment' && result.state !== s) markDeploymentPlacementSound()
        return result.state
      }
      return {
        ...result.state,
        gladiators: result.state.gladiators.map((g) =>
          g.id === id ? { ...g, tabletopPosition: undefined } : g,
        ),
      }
    })
  }, [mode, markDeploymentPlacementSound, setState, playerColor, syncEquipment])

  const onFreePlace = useCallback((id: string, position: { x: number; z: number }, resolved?: TablePositions) => {
    // Free drag always uses tabletop placement — including during deployment —
    // so pieces can leave the gate zone or the arena. Ready still requires zone hexes.
    setState((s) => {
      if (mode !== 'board' && s.phase !== 'deployment') return s
      return commitFreePlacement(s, id, position, resolved)
    })
  }, [mode])

  useEffect(() => {
    const rotate = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return
      if (event.key === 'Escape') {
        onClearSelection()
        return
      }
      if (mode !== 'board' || inspectCard || state.pendingAttack || trayPreview.state) return
      if (event.defaultPrevented) return
      const delta = keyFacingDelta(event.key)
      if (!delta) return
      const id = hoveredGladiatorId.current
      if (!id) return
      event.preventDefault()
      // Q turns left, E turns right. Same step as the facing buttons.
      setYawOffsets(previous => ({ ...previous, [id]: (previous[id] ?? 0) + delta }))
    }
    window.addEventListener('keydown', rotate)
    return () => window.removeEventListener('keydown', rotate)
  }, [mode, inspectCard, onClearSelection, state.pendingAttack, trayPreview.state])

  const fineRotate = useCallback((angle: number) => {
    if (state.pendingAttack || trayPreview.state || inspectCard) return
    if (mode !== 'board') return
    const id = hoveredGladiatorId.current
    if (!id) return
    setYawOffsets(previous => ({ ...previous, [id]: (previous[id] ?? 0) + angle }))
  }, [mode, inspectCard, state.pendingAttack, trayPreview.state])
  const cancelAction = useCallback(() => { setInspectCard(null); onClearSelection() }, [onClearSelection])

  const tableState = { ...viewState, gladiators: viewState.gladiators.map(g => {
    const settings = g.team === 'A' || g.team === 'B' || g.team === 'C' || g.team === 'D' ? liveSheets[g.team] : undefined
    if (!settings) return g
    const sheet = characterSheet(settings)
    return { ...g, name: sheet.character.title, stamina: sheet.stamina.current, staminaMax: sheet.stamina.max }
  }) }
  const selected = getSelectedGladiator({ ...weaponAttacks.combatState, selectedId: viewState.selectedId })
  // Selecting a miniature never opens the inspector; details live in Table tools.
  const sideColNeeded =
    toolsOpen || state.phase === 'deployment' || mode === 'automated'

  return (
    <div className="app-shell">
      <header id="match-menu" className={collapsed ? 'top-bar menu-chrome-collapsed' : 'top-bar'} hidden={collapsed}>
        <h1>Gladiator Arena</h1>
        <p className="subtitle">
          {`${mode === 'board' ? 'Board game' : mode === 'combat' ? 'Combat' : 'Automated'} · Playing as ${playerColor[0].toUpperCase()+playerColor.slice(1)}${room.active ? '' : ' · 1 / 2 to switch players'}`}
        </p>
        <PhaseTestMenu
          active={
            state.playtest.combatPractice || !!state.attackDeclaration || !!state.pendingAttack
              ? 'combat'
              : state.playtest.freeMovement || state.phase === 'activation'
              ? 'movement'
              : state.phase === 'deployment' || state.phase === 'deployed'
              ? 'deployment'
              : state.phase === 'chooseTactic' || state.phase === 'chooseOrder'
                ? 'initiation'
                : null
          }
          onCombat={() => {
            if (mode === 'combat' && state.playtest.combatPractice) return
            clearAttackTrayPlace()
            setBoardSelectedId(null)
            const seated = orderedTeams(state.gladiators.map((g) => g.team))
            dismissAttackTray(true, { ...createCombatPracticeState(state.playtest, seated.length, seated), seatOrder: state.seatOrder, drafted: state.drafted })
            setMode('combat')
          }}
          onBoardPhase={(phase) => {
            dismissAttackTray(true)
            setMode('board')
            clearAttackTrayPlace()
            const playtest = { ...state.playtest, combatPractice: undefined, freeMovement: undefined }
            rngRef.current = createMatchRng(Date.now() % 1_000_000)
            setBoardSelectedId(null)
            const seated = readMatchTeams()
            const next = phase === 'deployment'
                ? createDeploymentState(playtest, seated.length, seated)
                : phase === 'movement'
                  ? createMovementPhaseState(playtest, seated.length, seated)
                  : createChooseTacticState(playtest, seated.length, seated)
            setState({ ...next, seatOrder: state.seatOrder, drafted: state.drafted })
            // Keep the URL in sync so a refresh lands on the same jump target.
            const params = new URLSearchParams(location.search)
            params.set('setup', 'multiplayer')
            params.delete('deployment')
            params.delete('initiation')
            params.delete('movement')
            params.delete('combat')
            params.delete('test')
            if (phase === 'deployment') params.set('deployment', '1')
            if (phase === 'initiation') params.set('initiation', '1')
            if (phase === 'movement') params.set('movement', '1')
            history.replaceState(null, '', `/?${params.toString()}`)
          }}
        />
        <div className="header-actions">
          <label style={{display:'flex',alignItems:'center',gap:6}}>Players
            <select aria-label="Players" value={state.gladiators.length} onChange={(event) => {
              const count = clampPlayerCount(Number(event.target.value))
              const seated = TEAM_IDS.slice(0, count)
              setBoardSelectedId(null)
              rngRef.current = createMatchRng(Date.now() % 1_000_000)
              clearAttackTrayPlace()
              setState((current) => {
                const next = matchForTeams(seated, current.playtest)
                return mode === 'automated' && next.phase === 'table' ? { ...next, phase: 'initiative' } : next
              })
            }}>
              {Array.from({ length: 8 }, (_, index) => index + 2).map((count) => (
                <option key={count} value={count}>{count}</option>
              ))}
            </select>
          </label>
          <div className="match-colors" role="group" aria-label="Match colors">
            {TEAM_IDS.map((team) => {
              const seated = state.gladiators.some((g) => g.team === team)
              return (
                <button
                  key={team}
                  type="button"
                  className="match-color-swatch"
                  aria-label={TEAM_COLOR_NAMES[team]}
                  aria-pressed={seated}
                  title={TEAM_COLOR_NAMES[team]}
                  style={{ background: TEAM_COLORS[team] }}
                  onClick={() => {
                    const current = state.gladiators.map((g) => g.team)
                    const next = seated
                      ? current.filter((id) => id !== team)
                      : [...current, team]
                    if (orderedTeams(next).length < 2) return
                    setBoardSelectedId(null)
                    rngRef.current = createMatchRng(Date.now() % 1_000_000)
                    clearAttackTrayPlace()
                    setState((game) => {
                      const match = matchForTeams(next, game.playtest)
                      return mode === 'automated' && match.phase === 'table' ? { ...match, phase: 'initiative' } : match
                    })
                  }}
                />
              )
            })}
          </div>
          <label style={{display:'flex',alignItems:'center',gap:6}}>Your color
            <select aria-label="Your color" value={playerColor} onChange={e=>chooseColor(e.target.value as PlayerColor)}>
              {Object.values(PLAYER_COLORS).map(color=><option key={color} value={color}>{color[0].toUpperCase()+color.slice(1)}</option>)}
            </select>
          </label>
          <div className="play-mode-switch" role="group" aria-label="Play style">
            {([
              ['board', 'Board game'],
              ['automated', 'Automated (experimental)'],
            ] as const).map(([value, label]) => <button key={value} aria-pressed={mode === value} onClick={() => {
              if (value === mode) return
              dismissAttackTray(true)
              if (state.playtest.combatPractice) {
                setBoardSelectedId(null)
                setState((current) => ({
                  ...current,
                  phase: value === 'automated' ? 'initiative' : 'table',
                  activeGladiatorId: null,
                  selectedId: null,
                  hasMoved: false,
                  hasAttacked: false,
                  pendingAttack: null,
                  playtest: { ...current.playtest, combatPractice: undefined, freeMovement: undefined },
                }))
              } else if (value === 'automated') {
                setState(resumeAutomation)
              }
              setMode(value)
            }}>{label}</button>)}
            <button type="button" disabled>Free-for-all · later</button>
          </div>
          <a href="/player-board-lab.html?layout=hero" target="_blank" rel="noreferrer">Design lab &amp; all components</a>
          <a href="/rulebook/START-HERE.html" target="_blank" rel="noreferrer">Rulebook</a>
          <button className="reset-link" aria-expanded={toolsOpen} aria-controls="table-tools" onClick={() => setToolsOpen(open => !open)}>Table tools</button>
          <BackgroundMusic />
          <button
            type="button"
            className="reset-link"
            onClick={() => {
              const playtest = state.playtest
              clearAttackTrayPlace()
              rngRef.current = createMatchRng(Date.now() % 1_000_000)
              const seated = readMatchTeams()
              if (mode === 'combat') {
                dismissAttackTray(true, createCombatPracticeState({ ...playtest, combatPractice: undefined, freeMovement: undefined }, seated.length, seated))
                return
              }
              dismissAttackTray(true)
              setState({ ...createInitialState(seated.length, seated), phase: mode === 'automated' ? 'initiative' : 'table', playtest: { ...playtest, combatPractice: undefined } })
            }}
          >
            Reset table
          </button>
          <HideMenuButton className="reset-link" />
        </div>
      </header>

      {inspectCard && <div role="dialog" aria-modal="true" aria-label="Card artwork" onClick={() => setInspectCard(null)} style={{position:'fixed',inset:0,zIndex:100,background:'#000c',display:'grid',placeItems:'center'}}>
        <button autoFocus onClick={() => setInspectCard(null)} style={{position:'absolute',right:24,top:20}}>Close card ×</button>
        <img src={boardCards.find(card => card.id === inspectCard)?.url} alt={boardCards.find(card => card.id === inspectCard)?.title ?? 'Card'} style={{maxHeight:'85vh',maxWidth:'90vw'}}/>
      </div>}
      <div className="main-row">
        <div className="scene-wrap">
          <LoadingStatus/>
          {new URLSearchParams(window.location.search).get('hammer') === '1' && (
            <HammerImpactPanel impact={weaponAttacks.hammerImpact} state={viewState}
              disabled={!!trayPreview.state || trayRotationSetup} />
          )}
          <ArenaScene inventory={inventory} sheets={liveSheets} localPlayer={playerForColor(playerColor)} miniatures={miniatures} onBoardCards={setBoardCards} onInspectCard={setInspectCard}
            hammerImpact={weaponAttacks.hammerImpact}
            boardResourceState={state.drafted ? weaponAttacks.combatState : mode === 'board' ? tableState : viewState}
            aimedDefenderId={aimedTargetId}
            hoveredGladiatorId={hoveredGladiator}
            attackTrayAttackerId={attackTrayAttackerId}
            attackTrayReturning={attackTrayReturning}
            onAttackTrayReturned={dismissAttackTray}
            onAttackTrayRollState={weaponAttacks.onRollState}
            onEquipmentChange={weaponAttacks.onEquipmentChange}
            onCombatCommand={weaponAttacks.command}
            combatActor={weaponAttacks.actor}
            trayPreviewState={trayPreview.state}
            previewSlam={trayPreview.slam}
            onTrayPreviewCommand={trayPreview.onCommand}
            trayRotationSetup={trayRotationSetup}
            state={viewState}
            automated={mode === 'automated'}
            onSelect={onSelect}
            onHoverGladiator={onHoverGladiator}
            onClearSelection={onClearSelection}
            onPlace={onPlace}
            onApproachAttack={onApproachAttack}
            onPathMove={(hex, enteredFrom) => {
              if (state.attackDeclaration || state.pendingAttack) return
              const moverId = state.activeGladiatorId
              if (moverId) enteredFromRef.current = { id: moverId, to: { ...hex }, from: { ...enteredFrom } }
              setState((s) => {
                const keepFacing = (next: GameState) => {
                  if (next === s) enteredFromRef.current = null
                  return next
                }
                if (isCombatPractice(s) && s.activeGladiatorId) {
                  const stepped = moveInCombat(s, s.activeGladiatorId, hex)
                  if (stepped !== s) {
                    setAimedDefenderId(null)
                  }
                  return keepFacing(stepped)
                }
                if (isMovementSandbox(s) && s.activeGladiatorId) {
                  const stepped = moveInSandbox(s, s.activeGladiatorId, hex)
                  return keepFacing(stepped)
                }
                if (s.actingTeam !== playerForColor(playerColor)) return s
                const moved = moveActiveGladiator(weaponAttacks.syncEquipment(s), hex, rngRef.current)
                return keepFacing(moved.ok ? moved.state : s)
              })
            }}
            onFreePlace={onFreePlace}
            onFineRotate={fineRotate}
            onCancel={cancelAction}
            yawOffsets={yawOffsets}
            yawArrivals={attackArrivals}
            stoneUnlit={stoneUnlit}
            diceStation={diceStation}
            onTacticLocked={(tacticId) => {
              setState((s) => {
                if (s.phase !== 'chooseTactic') return s
                const gladiator = playerGladiator(s, playerForColor(playerColor))
                if (!gladiator) return s
                const locked = lockInitiationTactic(weaponAttacks.syncEquipment(s), gladiator.id, tacticId, rngRef.current)
                return locked.ok ? locked.state : s
              })
            }}
          />
          {!state.playtest.combatPractice && state.playtest.freeMovement && (
            <p className="match-setup-banner" role="status">
              Left-click a gladiator, then left-click a lit hex. Move the same one again whenever you want.
            </p>
          )}
          {state.phase === 'deployment' && (
            <DeployConfirmChrome
              player={playerForColor(playerColor)}
              state={viewState}
              onIntent={dispatch}
              onState={setState}
            />
          )}
          <GladiatorCombatPanels state={weaponAttacks.combatState} miniatures={miniatures}/>
          {weaponAttacks.error && !state.pendingAttack && <p className="match-setup-banner" role="alert">{weaponAttacks.error}</p>}
          <PerfectGuardResponse state={weaponAttacks.combatState} actor={weaponAttacks.actor} onCommand={action => {
            const accepted = weaponAttacks.command(action)
            if (accepted && action.type === 'cancel-target') setAimedDefenderId(null)
            return accepted
          }}/>
          {aimedAttacker && aimedTargetId && !state.attackDeclaration?.attackChoice && !attackTrayAttackerId && !trayPreview.state && (!weaponAttacks.actor || weaponAttacks.actor === aimedAttacker.team) && (
            <WeaponAttackChrome
              key={`${aimedAttacker.id}:${aimedTargetId}:${weaponAttacks.error ?? ''}`}
              state={weaponAttacks.combatState}
              attackerId={aimedAttacker.id}
              defenderId={aimedTargetId}
              onCommit={(abilityId) => {
                const defenderId = aimedTargetId
                const attackerId = aimedAttacker.id
                if (!weaponAttacks.commit(attackerId, defenderId, abilityId)) return false
                const update = attackFaceUpdate(state.gladiators, attackerId, defenderId, attackTurn.current + 1)
                if (update) {
                  attackTurn.current += 1
                  setYawOffsets((current) => ({ ...current, ...update.yaws }))
                  setAttackArrivals((current) => ({ ...current, ...update.arrivals }))
                }
                setAttackTrayReturning(false)
                setAttackTrayAttackerId(null)
                setAimedDefenderId(null)
                return true
              }}
            />
          )}
          {state.pendingAttack?.exchange && <CombatExchangeChrome state={state} actor={weaponAttacks.actor} onCommand={weaponAttacks.command} error={weaponAttacks.error}/>}
          {combatTrayGladiator && !attackTrayReturning && !state.pendingAttack?.exchange && (
            <AttackRollChrome
              state={attackTrayRollState}
              requireRoll={!!state.pendingAttack}
              onEnd={() => setAttackTrayReturning(true)}
            />
          )}
          {state.phase === 'chooseOrder' && (
            <OrderChoiceBanner
              state={viewState}
              color={playerColor}
              onChoose={(actFirst) => {
                setState((s) => {
                  if (s.phase !== 'chooseOrder') return s
                  if (teamForPlayer(playerForColor(playerColor)) !== s.initiativeWinner) return s
                  const chosen = chooseActivationOrder(s, actFirst, rngRef.current)
                  return chosen.ok ? chosen.state : s
                })
              }}
            />
          )}
          <PhaseFlowChrome state={viewState} player={playerForColor(playerColor)} onIntent={dispatch}
            onEndTurn={() => {
              setAimedDefenderId(null)
              setState(s => {
                if (s.actingTeam !== playerForColor(playerColor) || s.attackDeclaration || s.pendingAttack) return s
                const result = passActivation(weaponAttacks.syncEquipment(s), rngRef.current)
                return result.ok ? result.state : s
              })
            }}
            onNextRound={() => {
              if (state.phase !== 'betweenRound') return
              const next = beginNextRound(weaponAttacks.syncEquipment(state))
              setState(next)
              setSheets(previous => next.gladiators.reduce((all, g) => attackResourceSheets(all, next, g.id), previous))
            }}/>
        </div>

        <ShowSideColButton visible={sideColNeeded} />
        <div
          id="side-col"
          // Fighter controls overlay the table so selecting/deselecting never resizes the camera viewport.
          className={"side-col" + (mode !== 'automated' && !toolsOpen ? ' contextual-controls' : '')}
          hidden={!sideColNeeded || sideColCollapsed}
        >
          <div className="side-col-actions">
            <CollapseSideColButton className="reset-link" />
            {toolsOpen && selected && (
              <button type="button" className="reset-link" onClick={onClearSelection}>
                Close fighter controls ×
              </button>
            )}
          </div>
          {state.phase === 'deployment' && <DeploymentPanel state={viewState} onIntent={dispatch} />}
          <div id="table-tools" hidden={!toolsOpen}>
            <LightingControls/>
            <details className="tool-section"><summary>Controls</summary><div className="panel">
              <p>Left click: select · Left drag: move pieces</p>
              <p>Drag empty space: box select · Drag selection: move group · R: roll selected dice</p>
              <p>F: flip hovered / selected card · Double-click: inspect</p>
              <p>Right-click card: equip to your selected color</p>
              <p>Drop near a matching slot on your selected board to snap into place</p>
              <p>Hold Z while dragging: lower to the board</p>
              <p>Hover miniature · Q / E: turn 45° · Shift + wheel: turn 5° (no click)</p>
              <p>Right drag: orbit · Middle drag / WASD: pan</p>
              <p>Wheel: zoom · Space: reset view · Escape: unselect gladiator</p>
            </div></details>
            <ArenaMiniaturePicker value={miniatures} onChange={chooseMiniatures}/>
          <section className="panel">
            <h2>Table character sheets</h2>
            <label>Player <select aria-label="Character sheet player" value={sheetPlayer} onChange={e => setSheetPlayer(e.target.value as keyof TableSheets)}>{Object.keys(sheets).map(p => <option key={p}>{p}</option>)}</select></label>
            {(['weapon', 'offhand'] as const).map(slot => <label key={slot} style={{display:'block',margin:'8px 0'}}>{slot === 'weapon' ? 'Main hand' : 'Offhand'} <select aria-label={slot === 'weapon' ? 'Main hand' : 'Offhand'} value={liveSheets[sheetPlayer][slot]} onChange={e => changeSheet({[slot]: e.target.value})}>{slot === 'offhand' && <option value="">Empty</option>}{CATALOG.filter(c => c.category === 'Weapons' || (slot === 'offhand' && c.id === 'shield')).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>)}
            <CharacterSheet settings={liveSheets[sheetPlayer]} onChange={changeSheet}/>
          </section>
            <RosterPanel gladiators={viewState.gladiators} selectedId={viewState.selectedId} onSelect={onSelect}/>
          </div>
          {mode === 'automated' && !state.playtest.freeMovement && <TurnPanel state={state} mode={mode} onIntent={dispatch} />}
          {toolsOpen && selected && (
            <>
              {mode === 'board' && (
                <aside className="panel">
                  <h2>Manual adjustments · {selected.name}</h2>
                  {(['health', 'stamina'] as const).map(resource => <label className="stat-row" key={resource}>
                    {resource === 'health' ? 'Health' : 'Stamina'}
                    <input aria-label={'Manual ' + resource} type="number" min={0} max={resource === 'health' ? selected.healthMax : selected.staminaMax}
                      value={selected[resource]} onChange={event => { const value = event.target.valueAsNumber; const team = selected.team; const seated = team === 'A' || team === 'B' || team === 'C' || team === 'D'; if(resource==='stamina' && seated){const next={...sheets,[team]:sanitizeSettings('hero',{...liveSheets[team],staminaSpent:Math.max(0,selected.staminaMax-value)})};setSheets(next);try{localStorage.setItem('arena-character-sheets-v1',JSON.stringify(next))}catch{}}else setState(s => adjustManualResource(s, mode, selected.id, resource, value)) }} />
                  </label>)}
                </aside>
              )}
              <SelectionPanel
                selected={selected}
                manualFacing={mode === 'board'}
                redDiceCount={state.playtest.redDiceCount}
                blueDiceCount={state.playtest.blueDiceCount}
                onRotate={(delta) => {
                  if (!selected) return
                  setYawOffsets((prev) => ({
                    ...prev,
                    [selected.id]: (prev[selected.id] ?? 0) + delta,
                  }))
                }}
                onResetRotation={() => {
                  if (!selected) return
                  setYawOffsets((prev) => {
                    const next = { ...prev }
                    delete next[selected.id]
                    return next
                  })
                }}
              />
            </>
          )}
          <div hidden={!toolsOpen}>
          <details className="tool-section"><summary>Dice rolls & abilities</summary>
          <PowerDiceBox
            playtest={state.playtest}
            onRedCount={onRedCount}
            onBlueCount={onBlueCount}
            onBlackCount={onBlackCount}
            onGreenCount={onGreenCount}
            onWoodCount={onWoodCount}
            onBronzeCount={onBronzeCount}
            onSilverCount={onSilverCount}
            onGoldCount={onGoldCount}
            onGoldDistribution={onGoldDistribution}
            onStationChange={onDiceStationChange}
          />
          </details>
          <details className="tool-section"><summary>Advanced dice settings</summary>
          <PlaytestPanel
            playtest={state.playtest}
            onDistribution={(d: RedDistributionId) =>
              dispatch({ type: 'setRedDistribution', distribution: d })
            }
            onGoldDistribution={onGoldDistribution}
            onRedCount={onRedCount}
            onBlueCount={onBlueCount}
            onBlackCount={onBlackCount}
            onGreenCount={onGreenCount}
            onWoodCount={onWoodCount}
            onBronzeCount={onBronzeCount}
            onSilverCount={onSilverCount}
            onGoldCount={onGoldCount}
          />
          </details>
          <details className="tool-section"><summary>Match history</summary>
            {state.diceEvent && <DiceTray event={state.diceEvent} />}
            {state.lastCombat && <CombatPanel combat={state.lastCombat} />}
            <CombatLog entries={state.log} />
          </details>
          </div>
        </div>
      </div>
    </div>
  )
}
