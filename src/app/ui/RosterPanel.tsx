import { TEAM_COLORS } from '../../data'
import type { GladiatorState } from '../../rules'

type Props = {
  gladiators: GladiatorState[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function RosterPanel({
  gladiators,
  selectedId,
  onSelect,
}: Props) {
  return (
    <aside className="panel roster">
      <h2>Roster</h2>
      <ul className="roster-list">
        {gladiators.map((g) => {
          const selected = g.id === selectedId
          const className = [
            'roster-item',
            selected ? 'active' : '',
            g.defeated ? 'done' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <li key={g.id}>
              <button
                type="button"
                className={className}
                onClick={() => onSelect(g.id)}
              >
                <span
                  className="swatch"
                  style={{ background: TEAM_COLORS[g.team] }}
                  aria-hidden="true"
                />
                <span className="roster-name">{g.name}</span>
                <span className="roster-team">
                  {g.defeated ? 'out' : `T${g.team}`}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
