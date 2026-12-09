import {useSharedState} from './multiplayer/client'
import { colorForTeam, playerGladiator, teamForPlayer } from './scene/tacticPlacement'
import { PLAYER_COLORS, playerForColor, type PlayerColor } from './scene/tabletopEquipment'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { applyPlayIntent, chooseActivationOrder, lockInitiationTactic, moveActiveGladiator, passActivation, resumeAutomation, adjustManualResource, type PlayMode } from './playMode'
import type { TablePositions } from './scene/tabletopMotion'
import { placeMiniature } from './scene/freePlacement'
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
  type Rng,
} from '../rules'
import { PhaseTestMenu } from './ui/PhaseTestMenu'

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
import type { TargetMarkColor } from './scene/AttackTargetMarks'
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
import { DeployConfirmChrome } from './ui/gameChrome/DeployConfirmChrome'
import { PowerDiceBox } from './ui/PowerDiceBox'
import { BackgroundMusic } from './ui/BackgroundMusic'
import { DropSoundPicker } from './ui/DropSoundPicker'
import { CardSoundPicker } from './ui/CardSoundPicker'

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
          ? `${name} won initiative. Choose to act first or second. Turns then alternate.`
          : `${name} won initiative. Click ${name} to choose first or second.`}
      </p>
      {mine && (
        <div>
          <button type="button" onClick={() => onChoose(true)}>Act first</button>
          <button type="button" onClick={() => onChoose(false)}>Act second</button>
        </div>
      )}
    </div>
  )
}

function TurnBanner({
  state,
  color,
  onEndTurn,
}: {
  state: GameState
  color: PlayerColor
  onEndTurn: () => void
}) {
  const active = state.gladiators.find((g) => g.id === state.activeGladiatorId)
  const side = state.actingTeam ? fighterOnTeam(state, state.actingTeam) : null
  const name = active?.name ?? side?.name
  if (!name || !state.actingTeam) return null
  const mine = teamForPlayer(playerForColor(color)) === state.actingTeam
  return (
    <div className="match-setup-banner match-setup-banner--actions" role="status">
      <p>
        {mine
          ? `${name}'s turn. End it and the other side goes next.`
          : `Click ${name} — it's their turn.`}
      </p>
      {mine && (
        <button type="button" onClick={onEndTurn}>End turn</button>
      )}
    </div>
  )
}

function initiationBanner(state: GameState, color: PlayerColor): string {
  const waiting = state.gladiators.filter((g) => !g.defeated && !g.tacticId)
  const mine = playerGladiator(state, playerForColor(color))
  if (mine && !mine.tacticId) {
    const other = waiting.find((g) => g.id !== mine.id)
    return other
      ? `Choose ${mine.name}'s tactic and press Ready. Then click ${other.name} to choose theirs.`
      : `Choose ${mine.name}'s tactic and press Ready.`
  }
  const next = waiting[0]
  if (!next) return 'Both tactics are locked.'
  return `${mine?.name ?? 'This side'} is ready. Click ${next.name} to choose their tactic.`
}

export default function App() {
  const { collapsed } = useMenuChrome()
  const { collapsed: sideColCollapsed } = useSideColChrome()
  const [boardCards, setBoardCards] = useState<CardPreview[]>([])
  const [inspectCard, setInspectCard] = useState<string | null>(null)
  const [miniatures, setMiniatures] = useSharedState<ArenaMiniatures>('miniatures',() => {
    let saved: Partial<ArenaMiniatures> = {}
    try { saved = JSON.parse(localStorage.getItem('arena-miniatures-v1') ?? '{}') ?? {} } catch { /* use defaults */ }
    const query = new URLSearchParams(window.location.search)
    return {
      A: miniatureId(query.get('miniatureA') ?? '') ?? miniatureId(String(saved.A ?? '')) ?? 'felix',
      B: miniatureId(query.get('miniatureB') ?? '') ?? miniatureId(String(saved.B ?? '')) ?? 'cassius',
      C: miniatureId(query.get('miniatureC') ?? '') ?? miniatureId(String(saved.C ?? '')) ?? 'livia',
      D: miniatureId(query.get('miniatureD') ?? '') ?? miniatureId(String(saved.D ?? '')) ?? 'brutus',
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
  const [sheets, setSheets] = useSharedState<TableSheets>('sheets',() => {
    try { return tableSheets(JSON.parse(localStorage.getItem('arena-character-sheets-v1') ?? '{}')) } catch { return tableSheets() }
  })
  const [sheetPlayer, setSheetPlayer] = useState<keyof TableSheets>('A')
  const liveSheets = useMemo(() => selectedTableSheets(sheets, miniatures), [sheets, miniatures])
  const changeSheet = (patch: Partial<Settings>) => {
    const next = { ...sheets, [sheetPlayer]: sanitizeSettings('hero', { ...liveSheets[sheetPlayer], ...patch }) }
    setSheets(next)
    try { localStorage.setItem('arena-character-sheets-v1', JSON.stringify(next)) } catch { /* keep session */ }
  }
  const [toolsOpen, setToolsOpen] = useState(false)
  const [targetMarkColor, setTargetMarkColor] = useState<TargetMarkColor>('white')
  const [showAllColors, setShowAllColors] = useState(false)
  const [playerColor,setPlayerColor]=useState<PlayerColor>(()=>{try{return PLAYER_COLORS[playerForColor(localStorage.getItem('arena-player-color-v1')??'green')]}catch{return 'green'}})
  const chooseColor=(color:PlayerColor)=>{setPlayerColor(color);try{localStorage.setItem('arena-player-color-v1',color)}catch{/* Keep session selection. */}}
  const [mode, setMode] = useSharedState<PlayMode>('mode','board')
  const rngRef = useRef<Rng>(createMatchRng(42))
  const [state, setState] = useSharedState<GameState>('game',() => {
    const seated = readMatchTeams()
    const params = new URLSearchParams(window.location.search)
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
  /** Board-mode selection stays local so grabbing a miniature does not POST the full game cell. */
  const [boardSelectedId, setBoardSelectedId] = useState<string | null>(null)
  /** Pointer-over miniature for Q/E and Shift+wheel rotate (hover wins; no click). */
  const hoveredGladiatorId = useRef<string | null>(null)
  const onHoverGladiator = useCallback((id: string | null) => { hoveredGladiatorId.current = id }, [])
  /** Playtest miniature yaw offsets (radians) by gladiator id. */
  const [yawOffsets, setYawOffsets] = useSharedState<Record<string, number>>('yaw',{})
  const [diceStation, setDiceStation] = useState<DiceStationState | null>(null)
  const onDiceStationChange = useCallback((station: DiceStationState) => {
    setDiceStation(station)
  }, [])
  /** `?stoneUnlit=1` — base-color verify for original stone tops. */
  const stoneUnlit =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('stoneUnlit') === '1'

  const dispatch = useCallback((intent: Parameters<typeof applyIntent>[1]) => {
    setState((s) => {
      const result = applyPlayIntent(s, mode, intent, rngRef.current)
      return result.ok ? (intent.type === 'move' ? { ...result.state, gladiators: result.state.gladiators.map(g => g.id === intent.gladiatorId ? { ...g, tabletopPosition: undefined } : g) } : result.state) : s
    })
  }, [mode])

  const onSelect = useCallback((id: string) => {
    const gladiator = state.gladiators.find((g) => g.id === id)
    const seat = gladiator && !gladiator.defeated ? colorForTeam(gladiator.team) : null
    if (seat) chooseColor(seat)
    if (mode === 'board') { setBoardSelectedId(id); return }
    setState(s => s.selectedId === id ? s : { ...s, selectedId: id })
  }, [mode, state.gladiators])
  const onClearSelection = useCallback(() => {
    if (mode === 'board') { setBoardSelectedId(null); return }
    dispatch({ type: 'select', id: null })
  }, [mode, dispatch])
  const viewState = mode === 'board' ? { ...state, selectedId: boardSelectedId } : state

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

  const onPlace = useCallback((id: string, hex: HexCoord) => {
    setState((s) => {
      // Deployment is a drag-or-click placement, including while automated combat is on.
      const intentType = mode === 'board' || s.phase === 'deployment' ? 'place' : 'move'
      const result = applyPlayIntent(s, mode, { type: intentType, gladiatorId: id, to: hex }, rngRef.current)
      if (!result.ok) return s
      if (intentType !== 'move') return result.state
      return {
        ...result.state,
        gladiators: result.state.gladiators.map((g) =>
          g.id === id ? { ...g, tabletopPosition: undefined } : g,
        ),
      }
    })
  }, [mode])

  const onFreePlace = useCallback((id: string, position: { x: number; z: number }, resolved?: TablePositions) => {
    // Free drag always uses tabletop placement — including during deployment —
    // so pieces can leave the gate zone or the arena. Ready still requires zone hexes.
    setState((s) => {
      if (mode !== 'board' && s.phase !== 'deployment') return s
      return placeMiniature(s, id, position, resolved)
    })
  }, [mode])

  useEffect(() => {
    const rotate = (event: KeyboardEvent) => {
      if (mode !== 'board' || inspectCard || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return
      const direction = event.key.toLowerCase() === 'q' ? -1 : event.key.toLowerCase() === 'e' ? 1 : 0
      if (!direction) return
      const id = hoveredGladiatorId.current
      if (!id) return
      event.preventDefault()
      // Match SelectionPanel ↺/↻ step (60°).
      setYawOffsets(previous => ({ ...previous, [id]: (previous[id] ?? 0) + direction * Math.PI / 3 }))
    }
    window.addEventListener('keydown', rotate)
    return () => window.removeEventListener('keydown', rotate)
  }, [mode, inspectCard])

  const fineRotate = useCallback((angle: number) => {
    if (mode !== 'board' || inspectCard) return
    const id = hoveredGladiatorId.current
    if (!id) return
    setYawOffsets(previous => ({ ...previous, [id]: (previous[id] ?? 0) + angle }))
  }, [mode, inspectCard])
  const cancelAction = useCallback(() => { setInspectCard(null); onClearSelection() }, [onClearSelection])

  const tableState = { ...viewState, gladiators: viewState.gladiators.map(g => {
    const settings = g.team === 'A' || g.team === 'B' || g.team === 'C' || g.team === 'D' ? liveSheets[g.team] : undefined
    if (!settings) return g
    const sheet = characterSheet(settings)
    return { ...g, name: sheet.character.title, stamina: sheet.stamina.current, staminaMax: sheet.stamina.max }
  }) }
  const selected = getSelectedGladiator(mode === 'board' ? tableState : viewState)
  // chooseTactic keeps its UI in the scene; do not leave an empty brown side strip open.
  const sideColNeeded =
    toolsOpen || Boolean(selected) || state.phase === 'deployment' || mode === 'automated'

  return (
    <div className="app-shell">
      <header id="match-menu" className={collapsed ? 'top-bar menu-chrome-collapsed' : 'top-bar'} hidden={collapsed}>
        <h1>Gladiator Arena</h1>
        <p className="subtitle">
          {`${mode === 'board' ? 'Board game' : 'Automated'} · Playing as ${playerColor[0].toUpperCase()+playerColor.slice(1)}`}
        </p>
        <PhaseTestMenu
          active={
            state.phase === 'deployment'
              ? 'deployment'
              : state.phase === 'chooseTactic'
                ? 'initiation'
                : null
          }
          onBoardPhase={(phase) => {
            const playtest = state.playtest
            rngRef.current = createMatchRng(Date.now() % 1_000_000)
            setBoardSelectedId(null)
            const seated = readMatchTeams()
            setState(
              phase === 'deployment'
                ? createDeploymentState(playtest, seated.length, seated)
                : createChooseTacticState(playtest, seated.length, seated),
            )
            // Keep the URL in sync so a refresh lands on the same jump target.
            const params = new URLSearchParams(location.search)
            params.set('setup', 'multiplayer')
            if (phase === 'deployment') {
              params.set('deployment', '1')
              params.delete('initiation')
            } else {
              params.set('initiation', '1')
              params.delete('deployment')
            }
            params.delete('test')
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
            {(['board', 'automated'] as const).map(value => <button key={value} aria-pressed={mode === value} onClick={() => {
              if (value === 'automated') setState(resumeAutomation)
              setMode(value)
            }}>{value === 'board' ? 'Board game' : 'Automated (experimental)'}</button>)}
            <button type="button" disabled>Free-for-all · later</button>
          </div>
          <a href="/player-board-lab.html?layout=hero" target="_blank" rel="noreferrer">Design lab &amp; all components</a>
          <a href="/rulebook/START-HERE.html" target="_blank" rel="noreferrer">Rulebook</a>
          <button className="reset-link" aria-expanded={toolsOpen} aria-controls="table-tools" onClick={() => setToolsOpen(open => !open)}>Table tools</button>
          <BackgroundMusic />
          <DropSoundPicker />
          <CardSoundPicker />
          <button
            type="button"
            className="reset-link"
            onClick={() => {
              const playtest = state.playtest
              rngRef.current = createMatchRng(Date.now() % 1_000_000)
              const seated = readMatchTeams()
              setState({ ...createInitialState(seated.length, seated), phase: mode === 'automated' ? 'initiative' : 'table', playtest: { ...playtest } })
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
          <button
            type="button"
            className="target-mark-toggle"
            aria-pressed={targetMarkColor === 'red'}
            onClick={() => setTargetMarkColor((current) => (current === 'white' ? 'red' : 'white'))}
          >
            {targetMarkColor === 'white' ? 'Target marks: White' : 'Target marks: Red'}
          </button>
          <button
            type="button"
            className="all-colors-toggle"
            aria-pressed={showAllColors}
            onClick={() => setShowAllColors((current) => !current)}
          >
            {showAllColors ? 'All colors: On' : 'All colors: Off'}
          </button>
          <LoadingStatus/>
          <ArenaScene sheets={liveSheets} localPlayer={playerForColor(playerColor)} miniatures={miniatures} onBoardCards={setBoardCards} onInspectCard={setInspectCard}
            targetMarkColor={targetMarkColor}
            showAllColors={showAllColors}
            state={viewState}
            automated={mode === 'automated'}
            onSelect={onSelect}
            onHoverGladiator={onHoverGladiator}
            onClearSelection={onClearSelection}
            onPlace={onPlace}
            onPathMove={(hex) => {
              setState((s) => {
                const moved = moveActiveGladiator(s, hex, rngRef.current)
                return moved.ok ? moved.state : s
              })
            }}
            onFreePlace={onFreePlace}
            onFineRotate={fineRotate}
            onCancel={cancelAction}
            yawOffsets={yawOffsets}
            stoneUnlit={stoneUnlit}
            diceStation={diceStation}
            onTacticLocked={(tacticId) => {
              setState((s) => {
                if (s.phase !== 'chooseTactic') return s
                const gladiator = playerGladiator(s, playerForColor(playerColor))
                if (!gladiator) return s
                const locked = lockInitiationTactic(s, gladiator.id, tacticId, rngRef.current)
                return locked.ok ? locked.state : s
              })
            }}
          />
          {state.phase === 'deployment' && (
            <DeployConfirmChrome
              state={viewState}
              onIntent={dispatch}
              onState={setState}
            />
          )}
          {state.phase === 'chooseTactic' && (
            <p className="match-setup-banner" role="status">
              {initiationBanner(viewState, playerColor)}
            </p>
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
          {state.phase === 'activation' && (
            <TurnBanner
              state={viewState}
              color={playerColor}
              onEndTurn={() => {
                setState((s) => {
                  if (s.phase !== 'activation' || !s.actingTeam) return s
                  if (teamForPlayer(playerForColor(playerColor)) !== s.actingTeam) return s
                  const passed = passActivation(s, rngRef.current)
                  return passed.ok ? passed.state : s
                })
              }}
            />
          )}
          {state.phase === 'betweenRound' && (
            <p className="match-setup-banner" role="status">
              Both sides have acted. Turns alternate again next round.
            </p>
          )}
        </div>

        <ShowSideColButton visible={sideColNeeded} />
        <div
          id="side-col"
          className={"side-col" + (mode === 'board' && !toolsOpen ? ' contextual-controls' : '')}
          hidden={!sideColNeeded || sideColCollapsed}
        >
          <div className="side-col-actions">
            <CollapseSideColButton className="reset-link" />
            {selected && (
              <button type="button" className="reset-link" onClick={onClearSelection}>
                Close fighter controls ×
              </button>
            )}
          </div>
          {state.phase === 'deployment' && <DeploymentPanel state={viewState} onIntent={dispatch} />}
          <div id="table-tools" hidden={!toolsOpen}>
            <details className="tool-section"><summary>Controls</summary><div className="panel">
              <p>Left click: select · Left drag: move pieces</p>
              <p>Drag empty space: box select · Drag selection: move group · R: roll selected dice</p>
              <p>F: flip hovered / selected card · Double-click: inspect</p>
              <p>Right-click card: equip to your selected color</p>
              <p>Drop near a matching slot on your selected board to snap into place</p>
              <p>Hold Z while dragging: lower to the board</p>
              <p>Hover miniature · Q / E: turn 60° · Shift + wheel: turn 5° (no click)</p>
              <p>Right drag: orbit · Middle drag / WASD: pan</p>
              <p>Wheel: zoom · Space: reset view · Escape: cancel</p>
            </div></details>
            <ArenaMiniaturePicker value={miniatures} onChange={chooseMiniatures}/>
          <section className="panel">
            <h2>Table character sheets</h2>
            <label>Player <select aria-label="Character sheet player" value={sheetPlayer} onChange={e => setSheetPlayer(e.target.value as keyof TableSheets)}>{Object.keys(sheets).map(p => <option key={p}>{p}</option>)}</select></label>
            {(['weapon', 'offhand'] as const).map(slot => <label key={slot} style={{display:'block',margin:'8px 0'}}>{slot === 'weapon' ? 'Main hand' : 'Offhand'} <select aria-label={slot === 'weapon' ? 'Main hand' : 'Offhand'} value={liveSheets[sheetPlayer][slot]} onChange={e => changeSheet({[slot]: e.target.value})}>{CATALOG.filter(c => c.category === 'Weapons' || (slot === 'offhand' && c.id === 'shield')).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>)}
            <CharacterSheet settings={liveSheets[sheetPlayer]} onChange={changeSheet}/>
          </section>
            <RosterPanel gladiators={viewState.gladiators} selectedId={viewState.selectedId} onSelect={onSelect}/>
          </div>
          {mode === 'automated' && <TurnPanel state={state} mode={mode} onIntent={dispatch} />}
          {selected && (
            <>
              {mode === 'board' && (
                <aside className="panel">
                  <h2>Manual adjustments · {selected.name}</h2>
                  {(['health', 'stamina'] as const).map(resource => <label className="stat-row" key={resource}>
                    {resource === 'health' ? 'Health' : 'Stamina'}
                    <input aria-label={'Manual ' + resource} type="number" min={0} max={resource === 'health' ? selected.healthMax : selected.staminaMax}
                      value={selected[resource]} onChange={event => { const value = event.target.valueAsNumber; const seated = selected.team === 'A' || selected.team === 'B' || selected.team === 'C' || selected.team === 'D'; if(resource==='stamina' && seated){const next={...sheets,[selected.team]:sanitizeSettings('hero',{...liveSheets[selected.team],staminaSpent:Math.max(0,selected.staminaMax-value)})};setSheets(next);try{localStorage.setItem('arena-character-sheets-v1',JSON.stringify(next))}catch{}}else setState(s => adjustManualResource(s, mode, selected.id, resource, value)) }} />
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
