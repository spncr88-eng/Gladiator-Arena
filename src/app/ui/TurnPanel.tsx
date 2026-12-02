import type { GameState } from '../../rules'

type Props = {
  state: GameState
}

export function TurnPanel({ state }: Props) {
  return (
    <aside className="panel">
      <h2>Tabletop</h2>
      <div className="stat-row">
        <span className="label">Mode</span>
        <span className="value">Free placement</span>
      </div>
      <div className="stat-row">
        <span className="label">Round</span>
        <span className="value">{state.round}</span>
      </div>
      <div className="divider" />
      <p className="muted">
        Grab a miniature with left-click and drag it onto any empty hex — like
        a physical board or TTS. Camera: left-drag orbit, middle/right pan,
        scroll zoom.
      </p>
      <p className="muted tiny">
        Initiative / activation turns are off. Use the dice box to roll
        independently.
      </p>
      {state.phase === 'matchOver' && (
        <p className="combat-headline">Team {state.winner} wins!</p>
      )}
    </aside>
  )
}
