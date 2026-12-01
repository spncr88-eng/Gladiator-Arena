import { FACE_GLYPHS, FACE_LABELS } from '../../data'
import type { CombatResult } from '../../rules'

type Props = {
  combat: CombatResult | null
}

export function CombatPanel({ combat }: Props) {
  return (
    <aside className="panel">
      <h2>Combat</h2>
      {!combat ? (
        <p className="muted">
          Activate, then click an adjacent enemy. Mixed red/blue pools apply
          damage to HP.
        </p>
      ) : (
        <>
          <p className="combat-headline">
            {combat.attackerName} → {combat.defenderName}
          </p>
          <p className="muted tiny">{combat.weaponName}</p>
          <div className="divider" />
          <ul className="pair-list">
            {combat.rolls.map((r, i) => (
              <li
                key={i}
                className={
                  r.symbol === 'blank'
                    ? 'block'
                    : r.symbol === 'critical'
                      ? 'crit-line'
                      : 'hit'
                }
              >
                <span className={`die-inline ${r.color}`}>
                  {FACE_GLYPHS[r.symbol]}
                </span>{' '}
                {FACE_LABELS[r.symbol]}
                {r.damage > 0 ? ` (+${r.damage})` : ''}
              </li>
            ))}
          </ul>
          <div className="stat-row">
            <span className="label">Damage</span>
            <span className="value">{combat.totalDamage}</span>
          </div>
          <div className="stat-row">
            <span className="label">Criticals</span>
            <span className="value">{combat.criticals}</span>
          </div>
          <div className="stat-row">
            <span className="label">Precision</span>
            <span className="value">{combat.precision}</span>
          </div>
          <div className="stat-row">
            <span className="label">Poise</span>
            <span className="value">{combat.poise}</span>
          </div>
          <div className="stat-row">
            <span className="label">Defender HP</span>
            <span className="value">
              {combat.defenderHealthBefore} → {combat.defenderHealthAfter}
              {combat.defeated ? ' (defeated)' : ''}
            </span>
          </div>
        </>
      )}
    </aside>
  )
}
