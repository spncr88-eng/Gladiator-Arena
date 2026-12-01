import { TEAM_COLORS, WEAPON_DEFS } from '../../data'
import type { GladiatorState } from '../../rules'

type Props = {
  selected: GladiatorState | null
  moveAllowance: number | null
  redDiceCount: number
  blueDiceCount: number
  /** Playtest: nudge miniature yaw (radians step). */
  onRotate?: (deltaRad: number) => void
  onResetRotation?: () => void
}

const ROTATE_STEP = Math.PI / 12 // 15°

export function SelectionPanel({
  selected,
  moveAllowance,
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
          Activate a gladiator on the acting team, then move or attack.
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
        <span className="label die-red">Attack</span>
        <span className="value">
          {redDiceCount} red · {blueDiceCount} blue
        </span>
      </div>
      <div className="stat-row">
        <span className="label die-blue">Move</span>
        <span className="value">
          {moveAllowance ?? selected.blue} hex ({selected.blue} blue)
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
                onClick={() => onRotate(-ROTATE_STEP)}
              >
                ↺ 15°
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => onRotate(ROTATE_STEP)}
              >
                ↻ 15°
              </button>
              {onResetRotation && (
                <button
                  type="button"
                  className="chip"
                  onClick={onResetRotation}
                >
                  Face rival
                </button>
              )}
            </span>
          </div>
          <p className="muted tiny">
            Auto-faces nearest enemy; buttons add a playtest offset.
          </p>
        </>
      )}
    </aside>
  )
}
