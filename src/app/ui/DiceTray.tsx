import { useEffect, useState } from 'react'
import { FACE_GLYPHS, type FaceSymbol } from '../../data'
import type { DiceTrayEvent } from '../../rules'

type Props = {
  event: DiceTrayEvent | null
}

type Face = {
  key: string
  groupLabel: string
  display: string
  rolling: boolean
  color: string
  symbol?: FaceSymbol
}

type CombatTotals = {
  damage: number
  criticals: number
  precision: number
  poise: number
}

const COLOR_CLASS: Record<string, string> = {
  red: 'die-face red',
  black: 'die-face black',
  blue: 'die-face blue',
}

const COMBAT_SYMBOLS: FaceSymbol[] = [
  'blank',
  'hit',
  'doubleHit',
  'critical',
  'precision',
  'poise',
  'hitPoise',
]

function randomInitiativeFace(): string {
  return String(1 + Math.floor(Math.random() * 6))
}

function randomCombatGlyph(): string {
  const s = COMBAT_SYMBOLS[Math.floor(Math.random() * COMBAT_SYMBOLS.length)]!
  return FACE_GLYPHS[s]
}

export function DiceTray({ event }: Props) {
  const [faces, setFaces] = useState<Face[]>([])
  const [title, setTitle] = useState('Dice')
  const [groups, setGroups] = useState<{ label: string; color: string }[]>([])
  const [totals, setTotals] = useState<CombatTotals | null>(null)

  useEffect(() => {
    if (!event) return

    if (event.kind === 'initiative') {
      setTitle('Initiative roll')
      setTotals(null)
      setGroups(event.groups.map((g) => ({ label: g.label, color: g.color })))

      const initial: Face[] = []
      for (const group of event.groups) {
        group.values.forEach((_, i) => {
          initial.push({
            key: `${event.id}-${group.label}-${i}`,
            groupLabel: group.label,
            display: randomInitiativeFace(),
            rolling: true,
            color: group.color,
          })
        })
      }
      setFaces(initial)

      const flicker = window.setInterval(() => {
        setFaces((prev) =>
          prev.map((f) =>
            f.rolling ? { ...f, display: randomInitiativeFace() } : f,
          ),
        )
      }, 50)

      const settle = window.setTimeout(() => {
        window.clearInterval(flicker)
        const settled: Face[] = []
        for (const group of event.groups) {
          group.values.forEach((v, i) => {
            settled.push({
              key: `${event.id}-${group.label}-${i}`,
              groupLabel: group.label,
              display: String(v),
              rolling: false,
              color: group.color,
            })
          })
        }
        setFaces(settled)
      }, 700)

      return () => {
        window.clearInterval(flicker)
        window.clearTimeout(settle)
      }
    }

    setTitle('Combat roll')
    setTotals({
      damage: event.totalDamage,
      criticals: event.criticals,
      precision: event.precision,
      poise: event.poise,
    })
    setGroups(event.groups.map((g) => ({ label: g.label, color: g.color })))

    const initial: Face[] = []
    for (const group of event.groups) {
      group.symbols.forEach((_, i) => {
        initial.push({
          key: `${event.id}-${group.label}-${i}`,
          groupLabel: group.label,
          display: randomCombatGlyph(),
          rolling: true,
          color: group.color,
        })
      })
    }
    setFaces(initial)

    const flicker = window.setInterval(() => {
      setFaces((prev) =>
        prev.map((f) =>
          f.rolling ? { ...f, display: randomCombatGlyph() } : f,
        ),
      )
    }, 50)

    const settle = window.setTimeout(() => {
      window.clearInterval(flicker)
      const settled: Face[] = []
      for (const group of event.groups) {
        group.symbols.forEach((symbol, i) => {
          settled.push({
            key: `${event.id}-${group.label}-${i}`,
            groupLabel: group.label,
            display: FACE_GLYPHS[symbol],
            rolling: false,
            color: group.color,
            symbol,
          })
        })
      }
      setFaces(settled)
    }, 700)

    return () => {
      window.clearInterval(flicker)
      window.clearTimeout(settle)
    }
  }, [event])

  return (
    <aside className="panel dice-tray">
      <h2>{title}</h2>
      {faces.length === 0 ? (
        <p className="muted">
          Initiative (blue d6) and Power/Finesse D8s appear here when you roll.
        </p>
      ) : (
        <div className="dice-groups">
          {groups.map((g) => (
            <div key={g.label} className="dice-group">
              <div className="dice-group-label">{g.label}</div>
              <div className="dice-row">
                {faces
                  .filter((f) => f.groupLabel === g.label)
                  .map((f) => (
                    <span
                      key={f.key}
                      className={`${COLOR_CLASS[f.color] ?? 'die-face'} ${f.rolling ? 'rolling' : 'settled'} ${f.symbol === 'critical' ? 'crit' : ''} ${f.symbol === 'blank' ? 'blank' : ''}`}
                      title={f.symbol ?? f.display}
                    >
                      {f.display}
                    </span>
                  ))}
              </div>
            </div>
          ))}
          {totals && (
            <div className="roll-summary">
              <div className="stat-row">
                <span className="label">Damage</span>
                <span className="value">{totals.damage}</span>
              </div>
              <div className="stat-row">
                <span className="label">Criticals</span>
                <span className="value">{totals.criticals}</span>
              </div>
              <div className="stat-row">
                <span className="label">Precision</span>
                <span className="value">{totals.precision}</span>
              </div>
              <div className="stat-row">
                <span className="label">Poise</span>
                <span className="value">{totals.poise}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
