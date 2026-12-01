import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FACE_GLYPHS,
  FACE_LABELS,
  type PlaytestSettings,
} from '../../data'
import {
  createMatchRng,
  playtestPool,
  rollDicePool,
  summarizeRolls,
  type RolledFace,
  type RollSummary,
} from '../../rules'
import { DiceTrayScene } from '../dice/DiceTrayScene'
import { playTossSound } from '../dice/diceSound'

type Props = {
  playtest: PlaytestSettings
  onRedCount: (n: number) => void
  onBlueCount: (n: number) => void
}

const MAX = 8

export function PowerDiceBox({ playtest, onRedCount, onBlueCount }: Props) {
  const rngRef = useRef(createMatchRng(Date.now() % 1_000_000))
  const [tossNonce, setTossNonce] = useState(0)
  const [rolling, setRolling] = useState(false)
  const [rolls, setRolls] = useState<RolledFace[]>([])
  const [summary, setSummary] = useState<RollSummary | null>(null)
  const settledRef = useRef<Set<number>>(new Set())
  const expectCount = useRef(0)

  useEffect(() => {
    setRolls([])
    setSummary(null)
    setRolling(false)
    settledRef.current = new Set()
  }, [playtest.redDistribution])

  const totalDice = playtest.redDiceCount + playtest.blueDiceCount

  const onDieSettled = useCallback((id: number) => {
    settledRef.current.add(id)
    if (settledRef.current.size >= expectCount.current) {
      setRolling(false)
    }
  }, [])

  const roll = () => {
    if (rolling || totalDice <= 0) return
    playTossSound()
    const next = rollDicePool(playtestPool(playtest), playtest, rngRef.current)
    settledRef.current = new Set()
    expectCount.current = next.length
    setRolls(next)
    setSummary(summarizeRolls(next))
    setRolling(true)
    setTossNonce((n) => n + 1)
    window.setTimeout(() => setRolling(false), 2800)
  }

  const faceChips = useMemo(
    () =>
      rolls.map((r, i) => (
        <span
          key={i}
          className={`die-face ${r.color} settled ${r.symbol === 'critical' ? 'crit' : ''} ${r.symbol === 'blank' ? 'blank' : ''}`}
          title={`${r.color} · ${FACE_LABELS[r.symbol]}`}
        >
          {FACE_GLYPHS[r.symbol]}
        </span>
      )),
    [rolls],
  )

  return (
    <aside className="panel dice-box-panel">
      <h2>Dice box</h2>
      <p className="muted tiny">
        Physical D8s · rules resolve first · animation matches results
      </p>

      <div className="dice-box-viewport">
        <DiceTrayScene
          rolls={rolls}
          redDistribution={playtest.redDistribution}
          tossNonce={tossNonce}
          onDieSettled={onDieSettled}
        />
      </div>

      <div className="dice-box-controls">
        <div className="stat-row">
          <span className="label die-red">Red</span>
          <span className="value toggle-row">
            <button
              type="button"
              className="chip"
              disabled={rolling || playtest.redDiceCount <= 0}
              onClick={() => onRedCount(playtest.redDiceCount - 1)}
            >
              −
            </button>
            <span className="dice-count">{playtest.redDiceCount}</span>
            <button
              type="button"
              className="chip"
              disabled={rolling || playtest.redDiceCount >= MAX}
              onClick={() => onRedCount(playtest.redDiceCount + 1)}
            >
              +
            </button>
          </span>
        </div>
        <div className="stat-row">
          <span className="label die-blue">Blue</span>
          <span className="value toggle-row">
            <button
              type="button"
              className="chip"
              disabled={rolling || playtest.blueDiceCount <= 0}
              onClick={() => onBlueCount(playtest.blueDiceCount - 1)}
            >
              −
            </button>
            <span className="dice-count">{playtest.blueDiceCount}</span>
            <button
              type="button"
              className="chip"
              disabled={rolling || playtest.blueDiceCount >= MAX}
              onClick={() => onBlueCount(playtest.blueDiceCount + 1)}
            >
              +
            </button>
          </span>
        </div>

        <button
          type="button"
          className="primary-btn roll-btn"
          disabled={rolling || totalDice <= 0}
          onClick={roll}
        >
          {rolling ? 'Rolling…' : `Roll ${totalDice || 0}`}
        </button>
      </div>

      {summary && !rolling && (
        <div className="dice-box-results">
          <div className="dice-row symbols">{faceChips}</div>
          <div className="roll-summary">
            <div className="stat-row">
              <span className="label">Damage</span>
              <span className="value">{summary.totalDamage}</span>
            </div>
            <div className="stat-row">
              <span className="label">Criticals</span>
              <span className="value">{summary.criticals}</span>
            </div>
            <div className="stat-row">
              <span className="label">Precision</span>
              <span className="value">{summary.precision}</span>
            </div>
            <div className="stat-row">
              <span className="label">Poise</span>
              <span className="value">{summary.poise}</span>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
