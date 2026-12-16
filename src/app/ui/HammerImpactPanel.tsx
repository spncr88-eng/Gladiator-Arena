import { useState } from 'react'
import { hexDistance, type GameState } from '../../rules'
import { HAMMER_DEFAULTS, type HammerImpact, type HammerTuning } from '../scene/hammerImpact'
import './HammerImpactPanel.css'

const sliders: [keyof HammerTuning, string, number, number, number, string][] = [
  ['windupDegrees', 'Windup', 0, 16, 1, '°'],
  ['strikeDegrees', 'Forward tilt', 0, 22, 1, '°'],
  ['recoilDegrees', 'Recoil', 0, 28, 1, '°'],
  ['lunge', 'Lunge', 0, .3, .01, ''],
  ['windupMs', 'Windup time', 60, 400, 5, ' ms'],
  ['strikeMs', 'Strike time', 35, 200, 5, ' ms'],
  ['recoilMs', 'Recoil time', 30, 180, 5, ' ms'],
  ['wobbleDegrees', 'Wobble', 0, 9, .5, '°'],
  ['recoveryMs', 'Recovery', 300, 1500, 10, ' ms'],
]

export function HammerImpactPanel({ impact, state, disabled }: {
  impact: HammerImpact; state: GameState; disabled: boolean
}) {
  const [tuning, setTuning] = useState(HAMMER_DEFAULTS)
  const update = (next: HammerTuning) => {
    impact.configure(next)
    setTuning(next)
  }
  const fighters = state.gladiators.filter(g => !g.defeated)
  const attacker = fighters.find(g => g.id === (state.selectedId ?? state.activeGladiatorId)) ?? fighters[0]
  const defender = fighters.filter(g => g.team !== attacker.team)
    .sort((a, b) => hexDistance(attacker.position, a.position) - hexDistance(attacker.position, b.position))[0]
  return (
    <details className="hammer-impact-panel" open>
      <summary>Staggering Blow</summary>
      {sliders.map(([key, label, min, max, step, unit]) => (
        <label key={key}>{label}
          <input type="range" min={min} max={max} step={step} value={tuning[key]}
            onChange={e => update({ ...tuning, [key]: e.currentTarget.valueAsNumber })} />
          <span>{tuning[key]}{unit}</span>
        </label>
      ))}
      <button type="button" disabled={disabled || !!state.pendingAttack || !!state.attackDeclaration || !defender}
        onClick={() => impact.start(attacker, defender)}>Preview impact</button>
      <button type="button" onClick={() => update(HAMMER_DEFAULTS)}>Reset</button>
    </details>
  )
}
