import { TEAM_COLORS, WEAPON_DEFS } from '../../data'
import type { GladiatorState } from '../../rules'
import { keyFacingDelta } from '../scene/facingTurn'
import { equippedAttackPool } from '../../rules/weaponAttacks'

type Props = {
  manualFacing?: boolean
  selected: GladiatorState | null
  redDiceCount: number
  blueDiceCount: number
  /** Playtest: nudge miniature yaw (radians step). */
  onRotate?: (deltaRad: number) => void
  onResetRotation?: () => void
}

export function SelectionPanel({
  selected,
  manualFacing = false,
  redDiceCount,
  blueDiceCount,
  onRotate,
  onResetRotation,
}: Props) {
  if (!selected) {
    return (
      <aside className="panel">
        <h2>Selection</h2>
        <p className="muted">
          Select a miniature on the board, or pick one from the roster.
        </p>
      </aside>
    )
  }

  const teamColor = TEAM_COLORS[selected.team]
  const weapon = WEAPON_DEFS[selected.weaponId]

  return (
    <aside className="panel">
      <h2>Selection</h2>
      <div className="stat-row">
        <span className="label">Name</span>
        <span className="value">{selected.name}</span>
      </div>
      <div className="stat-row">
        <span className="label">Team</span>
        <span className="value team-badge" style={{ background: teamColor }}>
          Team {selected.team}
        </span>
      </div>
      <div className="divider" />
      <div className="stat-row">
        <span className="label">Health</span>
        <span className="value health-value">
          {selected.health} / {selected.healthMax}
        </span>
      </div>
      <div className="health-bar" aria-hidden="true">
        {Array.from({ length: selected.healthMax }, (_, i) => (
          <span
            key={i}
            className={i < selected.health ? 'pip filled health' : 'pip'}
          />
        ))}
      </div>
      <div className="divider" />
      <div className="stat-row">
        <span className="label">Weapon</span>
        <span className="value">{weapon?.name ?? selected.weaponId}</span>
      </div>
      <div className="stat-row">
        <span className="label die-red">Attack dice</span>
        <span className="value">
          {weapon?.hands ? equippedAttackPool(selected).map(entry => `${entry.count} ${entry.color}`).join(' · ') : `${redDiceCount} red · ${blueDiceCount} blue`}
        </span>
      </div>
      <div className="stat-row">
        <span className="label">Hex</span>
        <span className="value mono">
          ({selected.position.q}, {selected.position.r})
        </span>
      </div>
      <div className="divider" />
      <div className="stat-row">
        <span className="label">Stamina</span>
        <span className="value">
          {selected.stamina} / {selected.staminaMax}
        </span>
      </div>
      <div className="stamina-bar" aria-hidden="true">
        {Array.from({ length: selected.staminaMax }, (_, i) => (
          <span
            key={i}
            className={i < selected.stamina ? 'pip filled' : 'pip'}
          />
        ))}
      </div>
      {onRotate && (
        <>
          <div className="divider" />
          <div className="stat-row">
            <span className="label">Facing</span>
            <span className="value toggle-row">
              <button
                type="button"
                className="chip"
                onClick={() => onRotate(keyFacingDelta('q'))}
              >
                ↺ 45° (Q)
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => onRotate(keyFacingDelta('e'))}
              >
                ↻ 45° (E)
              </button>
              {onResetRotation && (
                <button
                  type="button"
                  className="chip"
                  onClick={onResetRotation}
                >
                  {manualFacing ? 'Reset facing' : 'Face rival'}
                </button>
              )}
            </span>
          </div>
          <p className="muted tiny">
            {manualFacing ? 'Hover a miniature · Q / E: turn 45° · Shift + wheel: fine turn (no click).' : 'Auto-faces nearest enemy; buttons add a playtest offset.'}
          </p>
        </>
      )}
    </aside>
  )
}
