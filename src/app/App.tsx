import { useCallback, useRef, useState } from 'react'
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

export default function App() {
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

  const selected = getSelectedGladiator(state)

  return (
    <div className="app-shell">
      <header className="top-bar">
        <h1>Gladiator Arena</h1>
        <p className="subtitle">
          Free tabletop placement · Seven D8 types · Red Option{' '}
          {state.playtest.redDistribution}
        </p>
        <div className="header-actions">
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

      <div className="main-row">
        <div className="scene-wrap">
          <ArenaScene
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
            gladiators={state.gladiators}
            selectedId={state.selectedId}
            onSelect={onSelect}
          />
          <CombatLog entries={state.log} />
        </div>
      </div>
    </div>
  )
}
