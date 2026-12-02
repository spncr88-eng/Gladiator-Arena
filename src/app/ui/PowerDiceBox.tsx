import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  COMMIT_COLOR_CHOICES,
  DIE_COLOR_LABELS,
  FACE_GLYPHS,
  FACE_LABELS,
  GOLD_DISTRIBUTION_LABELS,
  WILD_CHOICES,
  armorDiceTotal,
  offensiveDiceTotal,
  type FaceSymbol,
  type GoldDistributionId,
  type OffensiveDieColor,
  type PlaytestSettings,
} from '../../data'
import {
  PLAYTEST_DEFENSIVE_ABILITIES,
  absorbDamage,
  applyCommit,
  applyInstinctPlaceholder,
  applyKick,
  applyLock,
  applyPrecision,
  applyRecover,
  applyReroll,
  applySand,
  applySpecialPlaceholder,
  applyWild,
  createAbilitySession,
  createBlueAbilitySession,
  createMatchRng,
  isBlueAbilityFace,
  isGreenAbilityFace,
  partitionRolls,
  playtestAllPool,
  rollDicePool,
  summarizeRolls,
  type AbilitySession,
  type BlueAbilitySession,
  type RolledFace,
  type RollSummary,
} from '../../rules'
import { playTossSound } from '../dice/diceSound'
import type { DiceStationState } from '../scene/TableDiceStation'
import { diceStationPublicationKey } from './diceStationPublication'

type Props = {
  playtest: PlaytestSettings
  onRedCount: (n: number) => void
  onBlueCount: (n: number) => void
  onBlackCount: (n: number) => void
  onGreenCount: (n: number) => void
  onBronzeCount: (n: number) => void
  onSilverCount: (n: number) => void
  onGoldCount: (n: number) => void
  onGoldDistribution: (d: GoldDistributionId) => void
  /**
   * When set, the physical tray + count/roll controls live on the table
   * in the arena scene; this panel keeps ability results only.
   */
  onStationChange?: (station: DiceStationState) => void
}

const MAX = 8
const PLAYTEST_STAMINA = 3
const PLAYTEST_STAMINA_MAX = 3

type Pending =
  | { kind: 'reroll' | 'lock'; source: number }
  | { kind: 'wild'; source: number }
  | { kind: 'commit'; source: number }
  | { kind: 'precision'; source: number }
  | { kind: 'sand'; source: number }
  | null

export function PowerDiceBox({
  playtest,
  onRedCount,
  onBlueCount,
  onBlackCount,
  onGreenCount,
  onBronzeCount,
  onSilverCount,
  onGoldCount,
  onGoldDistribution,
  onStationChange,
}: Props) {
  const rngRef = useRef(createMatchRng(Date.now() % 1_000_000))
  const [tossNonce, setTossNonce] = useState(0)
  const [rolling, setRolling] = useState(false)
  const [rolls, setRolls] = useState<RolledFace[]>([])
  const [summary, setSummary] = useState<RollSummary | null>(null)
  const [greenSession, setGreenSession] = useState<AbilitySession | null>(null)
  const [blueSession, setBlueSession] = useState<BlueAbilitySession | null>(
    null,
  )
  const [pending, setPending] = useState<Pending>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const settledRef = useRef<Set<number>>(new Set())
  const expectCount = useRef(0)

  useEffect(() => {
    setRolls([])
    setSummary(null)
    setGreenSession(null)
    setBlueSession(null)
    setPending(null)
    setNotice(null)
    setRolling(false)
    settledRef.current = new Set()
  }, [playtest.redDistribution, playtest.goldDistribution])

  const totalDice = offensiveDiceTotal(playtest) + armorDiceTotal(playtest)

  const onDieSettled = useCallback((id: number) => {
    settledRef.current.add(id)
    if (settledRef.current.size >= expectCount.current) {
      setRolling(false)
    }
  }, [])

  const refreshSummary = (
    nextRolls: RolledFace[],
    _green: AbilitySession | null,
    _blue: BlueAbilitySession | null,
  ) => {
    const { offensive, armor } = partitionRolls(nextRolls)
    const base = summarizeRolls(nextRolls)
    const absorb = absorbDamage(
      summarizeRolls(offensive).totalDamage,
      armor,
    )
    setSummary(base)
    return absorb
  }

  const syncSessions = (
    green: AbilitySession | null,
    blue: BlueAbilitySession | null,
    reToss: boolean,
  ) => {
    const nextRolls = green?.rolls ?? blue?.rolls ?? rolls
    setGreenSession(green)
    setBlueSession(blue)
    setRolls(nextRolls)
    refreshSummary(nextRolls, green, blue)
    if (reToss) {
      playTossSound()
      settledRef.current = new Set()
      expectCount.current = nextRolls.length
      setRolling(true)
      setTossNonce((n) => n + 1)
      window.setTimeout(() => setRolling(false), 2800)
    }
  }

  const roll = () => {
    if (rolling || totalDice <= 0) return
    playTossSound()
    const next = rollDicePool(playtestAllPool(playtest), playtest, rngRef.current)
    settledRef.current = new Set()
    expectCount.current = next.length
    setRolls(next)
    refreshSummary(next, null, null)
    setGreenSession(createAbilitySession(next, PLAYTEST_STAMINA))
    setBlueSession(
      createBlueAbilitySession(next, PLAYTEST_STAMINA, PLAYTEST_STAMINA_MAX),
    )
    setPending(null)
    setNotice(null)
    setRolling(true)
    setTossNonce((n) => n + 1)
    window.setTimeout(() => setRolling(false), 2800)
  }

  const rollRef = useRef(roll)
  rollRef.current = roll

  // Keep action callbacks in refs so station publication depends on *data*
  // only — unstable parent inline lambdas must not retrigger forever.
  const countHandlersRef = useRef({
    onRedCount,
    onBlueCount,
    onBlackCount,
    onGreenCount,
    onBronzeCount,
    onSilverCount,
    onGoldCount,
    onGoldDistribution,
  })
  countHandlersRef.current = {
    onRedCount,
    onBlueCount,
    onBlackCount,
    onGreenCount,
    onBronzeCount,
    onSilverCount,
    onGoldCount,
    onGoldDistribution,
  }
  const onStationChangeRef = useRef(onStationChange)
  onStationChangeRef.current = onStationChange
  const lastStationKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const publish = onStationChangeRef.current
    if (!publish) return
    const key = diceStationPublicationKey({
      rolls,
      tossNonce,
      rolling,
      totalDice,
      playtest,
    })
    if (lastStationKeyRef.current === key) return
    lastStationKeyRef.current = key
    publish({
      rolls,
      tossNonce,
      onDieSettled,
      controls: {
        playtest,
        rolling,
        totalDice,
        onRedCount: (n) => countHandlersRef.current.onRedCount(n),
        onBlueCount: (n) => countHandlersRef.current.onBlueCount(n),
        onBlackCount: (n) => countHandlersRef.current.onBlackCount(n),
        onGreenCount: (n) => countHandlersRef.current.onGreenCount(n),
        onBronzeCount: (n) => countHandlersRef.current.onBronzeCount(n),
        onSilverCount: (n) => countHandlersRef.current.onSilverCount(n),
        onGoldCount: (n) => countHandlersRef.current.onGoldCount(n),
        onGoldDistribution: (d) =>
          countHandlersRef.current.onGoldDistribution(d),
        onRoll: () => rollRef.current(),
      },
    })
  }, [rolls, tossNonce, onDieSettled, playtest, rolling, totalDice])

  const startGreenAbility = (index: number) => {
    if (!greenSession || rolling) return
    const face = greenSession.rolls[index]
    if (!face || !isGreenAbilityFace(face.symbol)) return
    if (
      greenSession.consumedAbilityIndices.includes(index) &&
      face.symbol !== 'wild'
    ) {
      setNotice('That ability was already used.')
      return
    }
    if (face.symbol === 'special') {
      const result = applySpecialPlaceholder(greenSession, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      syncSessions(result.session, blueSession, false)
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
        : 'Lock: protect from cancel / forced reroll (armor may still absorb).',
    )
  }

  const startBlueAbility = (index: number) => {
    if (!blueSession || rolling) return
    const face = blueSession.rolls[index]
    if (!face || !isBlueAbilityFace(face.symbol)) return
    if (blueSession.consumedAbilityIndices.includes(index)) {
      setNotice('That ability was already used.')
      return
    }
    if (face.symbol === 'recover') {
      const result = applyRecover(blueSession, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      // Keep green rolls in sync for shared pool view
      const green =
        greenSession &&
        ({ ...greenSession, rolls: result.session.rolls, stamina: result.session.stamina })
      syncSessions(green, result.session, false)
      setNotice(result.session.log.at(-1) ?? null)
      return
    }
    if (face.symbol === 'instinct') {
      const result = applyInstinctPlaceholder(blueSession, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      const green =
        greenSession && { ...greenSession, rolls: result.session.rolls }
      syncSessions(green, result.session, false)
      setNotice(result.notice)
      return
    }
    if (face.symbol === 'kick') {
      const result = applyKick(blueSession, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      const green =
        greenSession && { ...greenSession, rolls: result.session.rolls }
      syncSessions(green, result.session, false)
      setNotice(result.session.log.at(-1) ?? null)
      return
    }
    if (face.symbol === 'precision') {
      setPending({ kind: 'precision', source: index })
      setNotice('Precision: disable one active defensive ability this attack.')
      return
    }
    if (face.symbol === 'sand') {
      setPending({ kind: 'sand', source: index })
      setNotice('Sand: remove one armor die from this attack’s defense pool.')
      return
    }
  }

  const onResultChipClick = (index: number) => {
    if ((!greenSession && !blueSession) || rolling) return
    if (pending?.kind === 'reroll' || pending?.kind === 'lock') {
      if (!greenSession) return
      if (index === pending.source) {
        setNotice('Pick a different die.')
        return
      }
      if (pending.kind === 'reroll') {
        const result = applyReroll(
          greenSession,
          pending.source,
          index,
          playtest,
          rngRef.current,
        )
        if (!result.ok) {
          setNotice(result.error)
          return
        }
        const blue =
          blueSession && { ...blueSession, rolls: result.session.rolls }
        syncSessions(result.session, blue, true)
        setPending(null)
        setNotice(result.session.log.at(-1) ?? null)
        return
      }
      const result = applyLock(greenSession, pending.source, index)
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      const blue =
        blueSession && { ...blueSession, rolls: result.session.rolls }
      syncSessions(result.session, blue, false)
      setPending(null)
      setNotice(result.session.log.at(-1) ?? null)
      return
    }
    if (pending?.kind === 'sand') {
      if (!blueSession) return
      const armorIndices = rolls
        .map((r, i) =>
          r.color === 'bronze' || r.color === 'silver' || r.color === 'gold'
            ? i
            : -1,
        )
        .filter((i) => i >= 0)
      const armorLocal = armorIndices.indexOf(index)
      if (armorLocal < 0) {
        setNotice('Pick an armor die (bronze / silver / gold).')
        return
      }
      const result = applySand(
        blueSession,
        pending.source,
        armorLocal,
        armorIndices.length,
      )
      if (!result.ok) {
        setNotice(result.error)
        return
      }
      const green =
        greenSession && { ...greenSession, rolls: result.session.rolls }
      syncSessions(green, result.session, false)
      setPending(null)
      setNotice(result.session.log.at(-1) ?? null)
      return
    }

    const face = rolls[index]
    if (!face) return
    if (isGreenAbilityFace(face.symbol)) startGreenAbility(index)
    else if (isBlueAbilityFace(face.symbol)) startBlueAbility(index)
  }

  const onWildChoice = (choice: FaceSymbol) => {
    if (!greenSession || pending?.kind !== 'wild') return
    const result = applyWild(greenSession, pending.source, choice)
    if (!result.ok) {
      setNotice(result.error)
      return
    }
    const blue =
      blueSession && { ...blueSession, rolls: result.session.rolls }
    syncSessions(result.session, blue, false)
    setPending(null)
    setNotice(`Wild became ${FACE_LABELS[choice]}. Activate it if desired.`)
  }

  const onCommitChoice = (color: OffensiveDieColor) => {
    if (!greenSession || pending?.kind !== 'commit') return
    const result = applyCommit(
      greenSession,
      pending.source,
      color,
      playtest,
      rngRef.current,
    )
    if (!result.ok) {
      setNotice(result.error)
      return
    }
    const blue =
      blueSession && {
        ...blueSession,
        rolls: result.session.rolls,
        stamina: result.session.stamina,
      }
    syncSessions(result.session, blue, true)
    setPending(null)
    setNotice(result.session.log.at(-1) ?? null)
  }

  const onPrecisionChoice = (abilityId: string) => {
    if (!blueSession || pending?.kind !== 'precision') return
    const result = applyPrecision(blueSession, pending.source, abilityId)
    if (!result.ok) {
      setNotice(result.error)
      return
    }
    const green =
      greenSession && { ...greenSession, rolls: result.session.rolls }
    syncSessions(green, result.session, false)
    setPending(null)
    setNotice(result.session.log.at(-1) ?? null)
  }

  const absorbPreview = useMemo(() => {
    if (!summary) return null
    const { offensive, armor } = partitionRolls(rolls)
    return absorbDamage(summarizeRolls(offensive).totalDamage, armor)
  }, [rolls, summary])

  const faceChips = useMemo(
    () =>
      rolls.map((r, i) => {
        const locked = greenSession?.lockedIndices.includes(i)
        const consumed =
          greenSession?.consumedAbilityIndices.includes(i) ||
          blueSession?.consumedAbilityIndices.includes(i)
        const ability =
          isGreenAbilityFace(r.symbol) || isBlueAbilityFace(r.symbol)
        const sandMarked =
          blueSession?.sandRemovedArmorIndices.includes(
            rolls
              .map((x, idx) =>
                x.color === 'bronze' ||
                x.color === 'silver' ||
                x.color === 'gold'
                  ? idx
                  : -1,
              )
              .filter((idx) => idx >= 0)
              .indexOf(i),
          ) &&
          (r.color === 'bronze' || r.color === 'silver' || r.color === 'gold')
        return (
          <button
            key={i}
            type="button"
            className={`die-face ${r.color} settled ${r.symbol === 'critical' ? 'crit' : ''} ${r.symbol === 'blank' ? 'blank' : ''} ${locked ? 'locked' : ''} ${ability ? 'ability' : ''} ${consumed ? 'consumed' : ''} ${sandMarked ? 'sand-removed' : ''}`}
            title={`${r.color} · ${FACE_LABELS[r.symbol]}${locked ? ' · Locked' : ''}${sandMarked ? ' · Sand removed' : ''}`}
            disabled={rolling}
            onClick={() => onResultChipClick(i)}
          >
            {FACE_GLYPHS[r.symbol]}
          </button>
        )
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handlers close over latest session
    [rolls, greenSession, blueSession, rolling, pending],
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

  const sharedLog = [
    ...(greenSession?.log ?? []),
    ...(blueSession?.log ?? []),
  ]

  const tableMode = !!onStationChange

  return (
    <aside className="panel dice-box-panel">
      <h2>{tableMode ? 'Dice results' : 'Dice box'}</h2>
      <p className="muted tiny">
        {tableMode
          ? 'Tray + roll controls are on the table beside the arena.'
          : 'Seven D8 types · offensive + armor · abilities after settle'}
      </p>

      {!tableMode && (
        <>
          <div className="dice-box-viewport">
            {/* Isolated canvas fallback if table station is not bound */}
            <div className="dice-box-fallback muted tiny">
              Use the table dice station in the arena view.
            </div>
          </div>

          <div className="dice-box-controls">
            <div className="muted tiny">Offensive</div>
            {colorRow('Red', 'die-red', playtest.redDiceCount, onRedCount)}
            {colorRow(
              'Black',
              'die-black',
              playtest.blackDiceCount,
              onBlackCount,
            )}
            {colorRow('Blue', 'die-blue', playtest.blueDiceCount, onBlueCount)}
            {colorRow(
              'Green',
              'die-green',
              playtest.greenDiceCount,
              onGreenCount,
            )}

            <div className="muted tiny" style={{ marginTop: '0.4rem' }}>
              Armor
            </div>
            {colorRow(
              'Bronze',
              'die-bronze',
              playtest.bronzeDiceCount,
              onBronzeCount,
            )}
            {colorRow(
              'Silver',
              'die-silver',
              playtest.silverDiceCount,
              onSilverCount,
            )}
            {colorRow('Gold', 'die-gold', playtest.goldDiceCount, onGoldCount)}

            <div className="stat-row">
              <span className="label">Gold table</span>
              <span className="value toggle-row wrap">
                {(['doubleHeavy', 'singleHeavy'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={
                      playtest.goldDistribution === id ? 'chip active' : 'chip'
                    }
                    disabled={rolling}
                    onClick={() => onGoldDistribution(id)}
                  >
                    {id === 'doubleHeavy' ? 'A' : 'B'}
                  </button>
                ))}
              </span>
            </div>
            <p className="muted tiny">
              {GOLD_DISTRIBUTION_LABELS[playtest.goldDistribution]}
            </p>

            <button
              type="button"
              className="primary-btn roll-btn"
              disabled={rolling || totalDice <= 0}
              onClick={roll}
            >
              {rolling ? 'Rolling…' : `Roll ${totalDice || 0}`}
            </button>
          </div>
        </>
      )}

      {summary && !rolling && (
        <div className="dice-box-results">
          <div className="dice-row symbols">{faceChips}</div>
          <p className="muted tiny">
            Click green/blue faces for abilities. Locked = bronze outline.
            Sand-removed armor = dimmed.
          </p>
          {(greenSession || blueSession) && (
            <div className="stat-row">
              <span className="label">Stamina</span>
              <span className="value">
                {blueSession?.stamina ?? greenSession?.stamina ?? 0}/
                {PLAYTEST_STAMINA_MAX}
              </span>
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

          {pending?.kind === 'precision' && (
            <div className="ability-menu">
              <div className="muted tiny">Disable defensive ability:</div>
              <div className="toggle-row wrap">
                {PLAYTEST_DEFENSIVE_ABILITIES.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="chip"
                    onClick={() => onPrecisionChoice(a.id)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pending?.kind === 'sand' && (
            <p className="muted tiny">
              Click a bronze / silver / gold result chip to remove it from this
              attack’s armor pool.
            </p>
          )}

          <div className="roll-summary">
            <div className="stat-row">
              <span className="label">Damage</span>
              <span className="value">{summary.totalDamage}</span>
            </div>
            {absorbPreview && (
              <>
                <div className="stat-row">
                  <span className="label">Armor</span>
                  <span className="value">{absorbPreview.totalProtection}</span>
                </div>
                <div className="stat-row">
                  <span className="label">After armor</span>
                  <span className="value">{absorbPreview.remainingDamage}</span>
                </div>
              </>
            )}
            <div className="stat-row">
              <span className="label">Criticals</span>
              <span className="value">{summary.criticals}</span>
            </div>
            <div className="stat-row">
              <span className="label">Blue</span>
              <span className="value">
                Rv{summary.recovers} P{summary.precision} K{summary.kicks} Sd
                {summary.sands} I{summary.instincts}
              </span>
            </div>
            <div className="stat-row">
              <span className="label">Green</span>
              <span className="value">
                R{summary.rerolls} L{summary.locks} C{summary.commits} S
                {summary.specials} W{summary.wilds}
              </span>
            </div>
            <div className="stat-row">
              <span className="label">Shields</span>
              <span className="value">
                {summary.shields} / ×2 {summary.doubleShields}
              </span>
            </div>
            {blueSession?.pendingKick && (
              <div className="stat-row">
                <span className="label">Kick plan</span>
                <span className="value">
                  {blueSession.pendingKick.pushHexes} hex · −
                  {blueSession.pendingKick.staminaLoss} sta
                </span>
              </div>
            )}
          </div>
          {sharedLog.length > 0 && (
            <ul className="ability-log">
              {sharedLog.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  )
}
