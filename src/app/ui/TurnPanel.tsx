import { attackTargets, canActivate, type GameState, type Intent } from '../../rules'
import type { PlayMode } from '../playMode'

type Props = { state: GameState; mode: PlayMode; onIntent: (intent: Intent) => void }
export function TurnPanel({ state, mode, onIntent }: Props) {
  const active = state.gladiators.find(g => g.id === state.activeGladiatorId)
  return <aside className="panel turn-panel">
    <h2>{mode === 'board' ? 'Board game' : 'Automated turns'}</h2>
    {mode === 'board' ? <>
      <p className="muted">Drag miniatures to empty hexes, move resource cubes, and roll dice independently. Select a fighter to adjust health or stamina.</p>
      <p className="muted tiny">Automated turns are paused. Switching modes keeps your pieces and match progress. Physical cubes are manual markers; they do not change the fighter stats.</p>
    </> : <>
      <p>Round {state.round} · {state.phase === 'activation' ? `Team ${state.actingTeam}` : state.phase === 'chooseOrder' ? `Team ${state.initiativeWinner} won initiative` : state.phase === 'matchOver' ? `Team ${state.winner} wins` : state.phase === 'betweenRound' ? 'Round complete' : 'Roll initiative'}</p>
      {state.phase === 'initiative' && <button onClick={() => onIntent({ type: 'rollInitiative' })}>Roll initiative</button>}
      {state.phase === 'chooseOrder' && <div className="toggle-row">
        <button onClick={() => onIntent({ type: 'chooseInitiativeOrder', actFirst: true })}>Act first</button>
        <button onClick={() => onIntent({ type: 'chooseInitiativeOrder', actFirst: false })}>Act second</button>
      </div>}
      {state.phase === 'activation' && !active && state.gladiators.filter(g => canActivate(state, g.id)).map(g => <button key={g.id} onClick={() => onIntent({ type: 'selectActivatingGladiator', gladiatorId: g.id })}>Activate {g.name}</button>)}
      {state.phase === 'activation' && active && <>
        <p>{active.name}: {state.hasMoved ? 'movement used' : 'click a highlighted hex to move'}; {state.hasAttacked ? 'attack used' : 'attack an adjacent rival'}.</p>
        {attackTargets(state, active.id).map(g => <button key={g.id} onClick={() => onIntent({ type: 'attack', attackerId: active.id, defenderId: g.id })}>Attack {g.name}</button>)}
        <button onClick={() => onIntent({ type: 'endActivation' })}>End activation</button>
      </>}
      {state.phase === 'betweenRound' && <button onClick={() => onIntent({ type: 'beginNextRound' })}>Begin next round</button>}
      <p className="muted tiny">Experimental: initiative, movement, attacks, damage and turns use the existing prototype rules. New card abilities and current dice balance are not fully automated. Cubes and the dice box remain independent manual tools.</p>
    </>}
  </aside>
}
