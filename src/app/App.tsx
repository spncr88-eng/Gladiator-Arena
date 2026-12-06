import { useCallback, useRef, useState } from 'react'
import './App.css'
import { useProgress } from '@react-three/drei'
import type { GoldDistributionId, HexCoord, RedDistributionId } from '../data'
import {
  applyIntent,
  createInitialState,
  createMatchRng,
  getSelectedGladiator,
  type GameState,
  type Rng,
} from '../rules'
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
import { PowerDiceBox } from './ui/PowerDiceBox'
import { BackgroundMusic } from './ui/BackgroundMusic'
import { DiceFacePreview } from './ui/DiceFacePreview'

import { tableSheets, selectedTableSheets, type TableSheets } from './scene/tableCharacterSheets'
import { CharacterSheet } from './scene/playerBoardLab/CharacterSheetPanel'
import { sanitizeSettings, type Settings } from './scene/playerBoardLab/layout'
import { characterSheet } from './scene/playerBoardLab/characterSheet'
import { CATALOG } from './scene/playerBoardLab/componentCatalog'

function LoadingStatus() {
  const { active, progress, item, errors } = useProgress()
  return active || errors.length ? <p role="status" style={{position:'absolute',left:16,bottom:16,zIndex:2,background:'#211e18',padding:12,color:'#ead5a7'}}>Loading tabletop {Math.round(progress)}% · {item.split('/').pop()}{errors.length ? ` · ${errors.join(', ')}` : ''}</p> : null
}
export default function App() {
  const [boardCards, setBoardCards] = useState<CardPreview[]>([])
  const [inspectCard, setInspectCard] = useState<string | null>(null)
  const [miniatures, setMiniatures] = useState<ArenaMiniatures>(() => {
    let saved: Partial<ArenaMiniatures> = {}
    try { saved = JSON.parse(localStorage.getItem('arena-miniatures-v1') ?? '{}') ?? {} } catch { /* use defaults */ }
    const query = new URLSearchParams(window.location.search)
    return { A: miniatureId(query.get('miniatureA') ?? '') ?? miniatureId(String(saved.A ?? '')) ?? 'felix', B: miniatureId(query.get('miniatureB') ?? '') ?? miniatureId(String(saved.B ?? '')) ?? 'cassius' }
  })
  const chooseMiniatures = (value: ArenaMiniatures) => {
    setMiniatures(value)
    try { localStorage.setItem('arena-miniatures-v1', JSON.stringify(value)) } catch { /* session selection still works */ }
  }
  const [sheets, setSheets] = useState<TableSheets>(() => {
    try { return tableSheets(JSON.parse(localStorage.getItem('arena-character-sheets-v1') ?? '{}')) } catch { return tableSheets() }
  })
  const [sheetPlayer, setSheetPlayer] = useState<keyof TableSheets>('A')
  const liveSheets = selectedTableSheets(sheets, miniatures)
  const changeSheet = (patch: Partial<Settings>) => {
    const next = { ...sheets, [sheetPlayer]: sanitizeSettings('hero', { ...liveSheets[sheetPlayer], ...patch }) }
    setSheets(next)
    try { localStorage.setItem('arena-character-sheets-v1', JSON.stringify(next)) } catch { /* keep session */ }
  }
  const rngRef = useRef<Rng>(createMatchRng(42))
  const [state, setState] = useState<GameState>(() => createInitialState())
  /** Playtest miniature yaw offsets (radians) by gladiator id. */
  const [yawOffsets, setYawOffsets] = useState<Record<string, number>>({})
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
      const result = applyIntent(s, intent, rngRef.current)
      return result.ok ? result.state : s
    })
  }, [])

  const onSelect = useCallback(
    (id: string) => dispatch({ type: 'select', id }),
    [dispatch],
  )
  const onClearSelection = useCallback(
    () => dispatch({ type: 'select', id: null }),
    [dispatch],
  )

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
      const result = applyIntent(
        s,
        { type: 'place', gladiatorId: id, to: hex },
        rngRef.current,
      )
      return result.ok ? result.state : s
    })
  }, [])

  const tableState = { ...state, gladiators: state.gladiators.map(g => {
    const sheet = characterSheet(liveSheets[g.team])
    return { ...g, name: sheet.character.title, stamina: sheet.stamina.current, staminaMax: sheet.stamina.max }
  }) }
  const selected = getSelectedGladiator(tableState)

  return (
    <div className="app-shell">
      <header className="top-bar">
        <h1>Gladiator Arena</h1>
        <p className="subtitle">
          Free tabletop placement · Seven D8 types · Red Option{' '}
          {state.playtest.redDistribution}
        </p>
        <div className="header-actions">
          <a href="/player-board-lab.html?layout=hero" target="_blank" rel="noreferrer">Design lab &amp; all components</a>
          <a href="/rulebook/START-HERE.html" target="_blank" rel="noreferrer">Rulebook</a>
          <BackgroundMusic />
          <button
            type="button"
            className="reset-link"
            onClick={() => {
              const playtest = state.playtest
              rngRef.current = createMatchRng(Date.now() % 1_000_000)
              setState({ ...createInitialState(), playtest: { ...playtest } })
            }}
          >
            Reset table
          </button>
        </div>
      </header>

      {inspectCard && <div role="dialog" aria-modal="true" aria-label="Card artwork" onClick={() => setInspectCard(null)} style={{position:'fixed',inset:0,zIndex:100,background:'#000c',display:'grid',placeItems:'center'}}>
        <button autoFocus onClick={() => setInspectCard(null)} style={{position:'absolute',right:24,top:20}}>Close card ×</button>
        <img src={boardCards.find(card => card.id === inspectCard)?.url} alt={boardCards.find(card => card.id === inspectCard)?.title ?? 'Card'} style={{maxHeight:'85vh',maxWidth:'90vw'}}/>
      </div>}
      <div className="main-row">
        <div className="scene-wrap">
          <LoadingStatus/>
          <ArenaScene sheets={liveSheets} miniatures={miniatures} onBoardCards={setBoardCards} onInspectCard={setInspectCard}
            state={state}
            onSelect={onSelect}
            onClearSelection={onClearSelection}
            onPlace={onPlace}
            yawOffsets={yawOffsets}
            stoneUnlit={stoneUnlit}
            diceStation={diceStation}
          />
        </div>

        <div className="side-col">
          <ArenaMiniaturePicker value={miniatures} onChange={chooseMiniatures}/>
          <section className="panel">
            <h2>Table character sheets</h2>
            <label>Player <select aria-label="Character sheet player" value={sheetPlayer} onChange={e => setSheetPlayer(e.target.value as keyof TableSheets)}>{Object.keys(sheets).map(p => <option key={p}>{p}</option>)}</select></label>
            {(['weapon', 'offhand'] as const).map(slot => <label key={slot} style={{display:'block',margin:'8px 0'}}>{slot === 'weapon' ? 'Main hand' : 'Offhand'} <select aria-label={slot === 'weapon' ? 'Main hand' : 'Offhand'} value={liveSheets[sheetPlayer][slot]} onChange={e => changeSheet({[slot]: e.target.value})}>{CATALOG.filter(c => c.category === 'Weapons' || (slot === 'offhand' && c.id === 'shield')).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>)}
            <CharacterSheet settings={liveSheets[sheetPlayer]} onChange={changeSheet}/>
          </section>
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
          <DiceFacePreview />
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
          <DiceTray event={state.diceEvent} />
          <TurnPanel state={state} />
          <CombatPanel combat={state.lastCombat} />
          <SelectionPanel
            selected={selected}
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
          <RosterPanel
            gladiators={tableState.gladiators}
            selectedId={state.selectedId}
            onSelect={onSelect}
          />
          <CombatLog entries={state.log} />
        </div>
      </div>
    </div>
  )
}
