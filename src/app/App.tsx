import { useCallback, useMemo, useRef, useState } from 'react'
import type { GoldDistributionId, HexCoord, RedDistributionId } from '../data'
import {
  applyIntent,
  attackTargets,
  createInitialState,
  createMatchRng,
  getSelectedGladiator,
  legalMoves,
  movementAllowance,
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
  const onActivate = useCallback(
    (id: string) =>
      dispatch({ type: 'selectActivatingGladiator', gladiatorId: id }),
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

  const onMoveTo = (hex: HexCoord) => {
    setState((s) => {
      const id = s.activeGladiatorId
      if (!id) return s
      const result = applyIntent(
        s,
        { type: 'move', gladiatorId: id, to: hex },
        rngRef.current,
      )
      return result.ok ? result.state : s
    })
  }

  const onSceneSelect = (id: string) => {
    setState((s) => {
      if (s.phase === 'matchOver') return s
      if (s.activeGladiatorId) {
        const attack = applyIntent(
          s,
          {
            type: 'attack',
            attackerId: s.activeGladiatorId,
            defenderId: id,
          },
          rngRef.current,
        )
        if (attack.ok) return attack.state
      }
      const activate = applyIntent(
        s,
        { type: 'selectActivatingGladiator', gladiatorId: id },
        rngRef.current,
      )
      if (activate.ok) return activate.state
      const select = applyIntent(s, { type: 'select', id }, rngRef.current)
      return select.ok ? select.state : s
    })
  }

  const selected = getSelectedGladiator(state)
  const moveId = state.activeGladiatorId
  const legalHexes = useMemo(
    () => (moveId ? legalMoves(state, moveId) : []),
    [state, moveId],
  )
  const targets = useMemo(
    () => (moveId ? attackTargets(state, moveId) : []),
    [state, moveId],
  )
  const allowance =
    moveId && selected?.id === moveId
      ? movementAllowance(state, moveId)
      : selected
        ? movementAllowance(state, selected.id)
        : null

  return (
    <div className="app-shell">
      <header className="top-bar">
        <h1>Gladiator Arena</h1>
        <p className="subtitle">
          Seven D8 types · Red Option {state.playtest.redDistribution} · HP
          combat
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
            Reset match
          </button>
        </div>
      </header>

      <div className="main-row">
        <div className="scene-wrap">
          <ArenaScene
            state={state}
            legalHexes={legalHexes}
            attackTargetIds={targets.map((t) => t.id)}
            onSelect={onSceneSelect}
            onClearSelection={onClearSelection}
            onMoveTo={onMoveTo}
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
          <TurnPanel
            state={state}
            onRollInitiative={() => dispatch({ type: 'rollInitiative' })}
            onChooseOrder={(actFirst) =>
              dispatch({ type: 'chooseInitiativeOrder', actFirst })
            }
            onEndActivation={() => dispatch({ type: 'endActivation' })}
            onBeginNextRound={() => dispatch({ type: 'beginNextRound' })}
          />
          <CombatPanel combat={state.lastCombat} />
          <SelectionPanel
            selected={selected}
            moveAllowance={
              state.activeGladiatorId &&
              selected?.id === state.activeGladiatorId &&
              !state.hasMoved
                ? allowance
                : selected
                  ? 0
                  : null
            }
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
            activeGladiatorId={state.activeGladiatorId}
            stateForQueries={state}
            onSelect={onSelect}
            onActivate={onActivate}
          />
          <CombatLog entries={state.log} />
        </div>
      </div>
    </div>
  )
}
