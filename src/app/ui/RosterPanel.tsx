import { TEAM_COLORS } from '../../data'
import {
  canActivate,
  isActivated,
  type GladiatorState,
} from '../../rules'

type Props = {
  gladiators: GladiatorState[]
  selectedId: string | null
  activeGladiatorId: string | null
  stateForQueries: Parameters<typeof canActivate>[0]
  onSelect: (id: string) => void
  onActivate: (id: string) => void
}

export function RosterPanel({
  gladiators,
  selectedId,
  activeGladiatorId,
  stateForQueries,
  onSelect,
  onActivate,
}: Props) {
  return (
    <aside className="panel roster">
      <h2>Roster</h2>
      <ul className="roster-list">
        {gladiators.map((g) => {
          const selected = g.id === selectedId
          const activating = g.id === activeGladiatorId
          const done = isActivated(stateForQueries, g.id)
          const eligible = canActivate(stateForQueries, g.id)
          const className = [
            'roster-item',
            selected ? 'active' : '',
            activating ? 'activating' : '',
            done ? 'done' : '',
            eligible ? 'eligible' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <li key={g.id}>
              <button
                type="button"
                className={className}
                onClick={() => {
                  if (eligible) onActivate(g.id)
                  else onSelect(g.id)
                }}
              >
                <span
                  className="swatch"
                  style={{ background: TEAM_COLORS[g.team] }}
                  aria-hidden="true"
                />
                <span className="roster-name">{g.name}</span>
                <span className="roster-team">
                  {done ? 'done' : eligible ? 'go' : `T${g.team}`}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
