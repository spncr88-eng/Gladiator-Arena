import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  COMMIT_COLOR_CHOICES,
  DIE_COLOR_LABELS,
  FACE_GLYPHS,
  FACE_LABELS,
  WILD_CHOICES,
  type DieColor,
  type FaceSymbol,
  type PlaytestSettings,
} from '../../data'
import {
  applyCommit,
  applyLock,
  applyReroll,
  applySpecialPlaceholder,
  applyWild,
  createAbilitySession,
  createMatchRng,
  isGreenAbilityFace,
  playtestPool,
  rollDicePool,
  summarizeRolls,
  type AbilitySession,
  type RolledFace,
  type RollSummary,
} from '../../rules'
import { DiceTrayScene } from '../dice/DiceTrayScene'
import { playTossSound } from '../dice/diceSound'

type Props = {
  playtest: PlaytestSettings
  onRedCount: (n: number) => void
  onBlueCount: (n: number) => void
  onBlackCount: (n: number) => void
  onGreenCount: (n: number) => void
}

const MAX = 8
const PLAYTEST_STAMINA = 3

type Pending =
  | { kind: 'reroll' | 'lock'; source: number }
  | { kind: 'wild'; source: number }
  | { kind: 'commit'; source: number }
  | null

export function PowerDiceBox({
  playtest,
  onRedCount,
  onBlueCount,
  onBlackCount,
  onGreenCount,
}: Props) {
  const rngRef = useRef(createMatchRng(Date.now() % 1_000_000))
  const [tossNonce, setTossNonce] = useState(0)
  const [rolling, setRolling] = useState(false)
  const [rolls, setRolls] = useState<RolledFace[]>([])
  const [summary, setSummary] = useState<RollSummary | null>(null)
  const [session, setSession] = useState<AbilitySession | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const settledRef = useRef<Set<number>>(new Set())
  const expectCount = useRef(0)

  useEffect(() => {
    setRolls([])
    setSummary(null)
    setSession(null)
    setPending(null)
    setNotice(null)
    setRolling(false)
    settledRef.current = new Set()
  }, [playtest.redDistribution])

  const totalDice =
    playtest.redDiceCount +
    playtest.blueDiceCount +
    playtest.blackDiceCount +
    playtest.greenDiceCount

  const onDieSettled = useCallback((id: number) => {
    settledRef.current.add(id)
    if (settledRef.current.size >= expectCount.current) {
      setRolling(false)
    }
  }, [])

  const syncFromSession = (next: AbilitySession, reToss: boolean) => {
    setSession(next)
    setRolls(next.rolls)
    setSummary(summarizeRolls(next.rolls))
    if (reToss) {
      playTossSound()
      settledRef.current = new Set()
      expectCount.current = next.rolls.length
      setRolling(true)
      setTossNonce((n) => n + 1)
      window.setTimeout(() => setRolling(false), 2800)
    }
  }

  const roll = () => {
    if (rolling || totalDice <= 0) return
    playTossSound()
    const next = rollDicePool(playtestPool(playtest), playtest, rngRef.current)
    settledRef.current = new Set()
    expectCount.current = next.length
    setRolls(next)
    setSummary(summarizeRolls(next))
    setSession(createAbilitySession(next, PLAYTEST_STAMINA))
    setPending(null)
    setNotice(null)
    setRolling(true)
    setTossNonce((n) => n + 1)
    window.setTimeout(() => setRolling(false), 2800)
  }

  const startAbility = (index: number) => {
    if (!session || rolling) return
    const face = session.rolls[index]
    if (!face || !isGreenAbilityFace(face.symbol)) return
    if (session.consumedAbilityIndices.includes(index) && face.symbol !== 'wild') {
      setNotice('That ability was already used.')
      return
    }
    if (face.symbol === 'special') {
      const result = applySpecialPlaceholder(session, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      syncFromSession(result.session, false)
      setNotice(result.notice)
      setPending(null)
      return
    }
    if (face.symbol === 'wild') {
      setPending({ kind: 'wild', source: index })
      setNotice('Wild: choose Reroll, Lock, Commit, or Special.')
      return
    }
    if (face.symbol === 'commit') {
      setPending({ kind: 'commit', source: index })
      setNotice('Commit: spend 1 stamina — pick a die color to add.')
      return
    }
    setPending({ kind: face.symbol as 'reroll' | 'lock', source: index })
    setNotice(
      face.symbol === 'reroll'
        ? 'Reroll: click another die to reroll it.'
        : 'Lock: click another die to protect it.',
    )
  }

  const onResultChipClick = (index: number) => {
    if (!session || rolling) return
    if (pending?.kind === 'reroll' || pending?.kind === 'lock') {
      if (index === pending.source) {
        setNotice('Pick a different die.')
        return
      }
      if (pending.kind === 'reroll') {
        const result = applyReroll(
          session,
          pending.source,
          index,
          playtest,
          rngRef.current,
        )
        if (!result.ok) {
          setNotice(result.error)
          return
        }
        syncFromSession(result.session, true)
        setPending(null)
        setNotice(result.session.log.at(-1) ?? null)
        return
      }
      const result = applyLock(session, pending.source, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      syncFromSession(result.session, false)
      setPending(null)
      setNotice(result.session.log.at(-1) ?? null)
      return
    }
    startAbility(index)
  }

  const onWildChoice = (choice: FaceSymbol) => {
    if (!session || pending?.kind !== 'wild') return
    const result = applyWild(session, pending.source, choice)
    if (!result.ok) {
      setNotice(result.error)
      return
    }
    syncFromSession(result.session, false)
    setPending(null)
    setNotice(`Wild became ${FACE_LABELS[choice]}. Activate it if desired.`)
  }

  const onCommitChoice = (color: DieColor) => {
    if (!session || pending?.kind !== 'commit') return
    const result = applyCommit(
      session,
      pending.source,
      color,
      playtest,
      rngRef.current,
    )
    if (!result.ok) {
      setNotice(result.error)
      return
    }
    syncFromSession(result.session, true)
    setPending(null)
    setNotice(result.session.log.at(-1) ?? null)
  }

  const faceChips = useMemo(
    () =>
      rolls.map((r, i) => {
        const locked = session?.lockedIndices.includes(i)
        const consumed = session?.consumedAbilityIndices.includes(i)
        const ability = isGreenAbilityFace(r.symbol)
        return (
          <button
            key={i}
            type="button"
            className={`die-face ${r.color} settled ${r.symbol === 'critical' ? 'crit' : ''} ${r.symbol === 'blank' ? 'blank' : ''} ${locked ? 'locked' : ''} ${ability ? 'ability' : ''} ${consumed ? 'consumed' : ''}`}
            title={`${r.color} · ${FACE_LABELS[r.symbol]}${locked ? ' · Locked' : ''}`}
            disabled={rolling}
            onClick={() => onResultChipClick(i)}
          >
            {FACE_GLYPHS[r.symbol]}
          </button>
        )
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handlers close over latest session
    [rolls, session, rolling, pending],
  )

  const colorRow = (
    label: string,
    className: string,
    value: number,
    onChange: (n: number) => void,
  ) => (
    <div className="stat-row">
      <span className={`label ${className}`}>{label}</span>
      <span className="value toggle-row">
        <button
          type="button"
          className="chip"
          disabled={rolling || value <= 0}
          onClick={() => onChange(value - 1)}
        >
          −
        </button>
        <span className="dice-count">{value}</span>
        <button
          type="button"
          className="chip"
          disabled={rolling || value >= MAX}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </span>
    </div>
  )

  return (
    <aside className="panel dice-box-panel">
      <h2>Dice box</h2>
      <p className="muted tiny">
        Four-color D8s · rules first · green abilities after settle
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
        {colorRow('Red', 'die-red', playtest.redDiceCount, onRedCount)}
        {colorRow('Black', 'die-black', playtest.blackDiceCount, onBlackCount)}
        {colorRow('Blue', 'die-blue', playtest.blueDiceCount, onBlueCount)}
        {colorRow('Green', 'die-green', playtest.greenDiceCount, onGreenCount)}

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
          <p className="muted tiny">
            Click a green face to use its ability. Locked dice show a bronze
            outline.
          </p>
          {session && (
            <div className="stat-row">
              <span className="label">Stamina</span>
              <span className="value">{session.stamina}</span>
            </div>
          )}
          {notice && <p className="ability-notice">{notice}</p>}

          {pending?.kind === 'wild' && (
            <div className="ability-menu">
              <div className="muted tiny">Convert Wild to:</div>
              <div className="toggle-row wrap">
                {WILD_CHOICES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="chip"
                    onClick={() => onWildChoice(c)}
                  >
                    {FACE_GLYPHS[c]} {FACE_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pending?.kind === 'commit' && (
            <div className="ability-menu">
              <div className="muted tiny">Commit (+1 die, −1 stamina):</div>
              <div className="toggle-row wrap">
                {COMMIT_COLOR_CHOICES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip die-${c}`}
                    onClick={() => onCommitChoice(c)}
                  >
                    {DIE_COLOR_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>
          )}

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
            <div className="stat-row">
              <span className="label">Green</span>
              <span className="value">
                R{summary.rerolls} L{summary.locks} C{summary.commits} S
                {summary.specials} W{summary.wilds}
              </span>
            </div>
          </div>
          {session && session.log.length > 0 && (
            <ul className="ability-log">
              {session.log.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  )
}
