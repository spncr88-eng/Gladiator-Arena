import type { LogEntry } from '../../rules'

type Props = {
  entries: LogEntry[]
}

export function CombatLog({ entries }: Props) {
  const recent = entries.slice(-12).reverse()
  return (
    <aside className="panel log-panel">
      <h2>Log</h2>
      {recent.length === 0 ? (
        <p className="muted">No events yet.</p>
      ) : (
        <ul className="log-list">
          {recent.map((e) => (
            <li key={e.id}>{e.text}</li>
          ))}
        </ul>
      )}
    </aside>
  )
}
