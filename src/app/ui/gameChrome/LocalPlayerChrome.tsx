import type { GameState, GladiatorState } from '../../../rules'
import './LocalPlayerChrome.css'

export function LocalPlayerChrome({ state, players, selectedId, onSelect }: {
  state: GameState; players: readonly GladiatorState[]; selectedId: string | null; onSelect: (id: string) => void
}) {
  const pending = state.pendingAttack
  const nextId = pending ? pending.exchange?.stage === 'attack' ? pending.attackerId
    : pending.exchange?.stage === 'defense' ? pending.defenderId : null
    : state.attackDeclaration ? state.attackDeclaration.attackChoice ? state.attackDeclaration.defenderId
      : state.attackDeclaration.defenderReady ? state.attackDeclaration.attackerId : null : null
  const nextIndex = players.findIndex(g => g.id === nextId)
  return <div className="local-players" role="group" aria-label="Local player control">
    <div className="local-players__buttons">{players.map((g, i) => <button key={g.id} type="button"
      aria-label={`Control P${i + 1}: ${g.name}`} aria-pressed={selectedId === g.id} aria-keyshortcuts={String(i + 1)}
      disabled={g.defeated} onClick={() => onSelect(g.id)}>
      <kbd>{i + 1}</kbd><span>P{i + 1} · {g.name}</span>
    </button>)}</div>
    {nextIndex >= 0 && nextId !== selectedId && <span className="local-players__hint" role="status">
      Switch to P{nextIndex + 1} · Press {nextIndex + 1} to {pending ? 'continue combat' : state.attackDeclaration?.defenderReady ? 'choose an attack' : 'respond'}
    </span>}
  </div>
}
