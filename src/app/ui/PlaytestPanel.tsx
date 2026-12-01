import type { RedDistributionId } from '../../data'
import type { PlaytestState } from '../../rules'

type Props = {
  playtest: PlaytestState
  onDistribution: (d: RedDistributionId) => void
  onRedCount: (n: number) => void
  onBlueCount: (n: number) => void
}

const TABLE_BLURBS: Record<RedDistributionId, string> = {
  C: 'C: 3 blank · 2 hit · 2 double · 1 crit',
  D: 'D: 2 blank · 3 hit · 2 double · 1 crit',
  E: 'E (default): 3 blank · 1 hit · 3 double · 1 crit · avg 1.0',
}

export function PlaytestPanel({
  playtest,
  onDistribution,
  onRedCount,
  onBlueCount,
}: Props) {
  return (
    <aside className="panel">
      <h2>Playtest</h2>
      <p className="muted tiny">
        Red Power table + mixed pool counts (also drives combat attacks).
      </p>

      <div className="stat-row">
        <span className="label">Red table</span>
        <span className="value toggle-row">
          {(['C', 'D', 'E'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={
                playtest.redDistribution === id ? 'chip active' : 'chip'
              }
              onClick={() => onDistribution(id)}
            >
              {id}
            </button>
          ))}
        </span>
      </div>
      <p className="muted tiny">{TABLE_BLURBS[playtest.redDistribution]}</p>
      <p className="muted tiny">
        Blue Finesse: 4 hit · 1 crit · 1 Precision · 1 Poise · 1 Hit+Poise · avg
        0.75
      </p>

      <div className="stat-row">
        <span className="label die-red">Red</span>
        <span className="value toggle-row">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={playtest.redDiceCount === n ? 'chip active' : 'chip'}
              onClick={() => onRedCount(n)}
            >
              {n}
            </button>
          ))}
        </span>
      </div>
      <div className="stat-row">
        <span className="label die-blue">Blue</span>
        <span className="value toggle-row">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={playtest.blueDiceCount === n ? 'chip active' : 'chip'}
              onClick={() => onBlueCount(n)}
            >
              {n}
            </button>
          ))}
        </span>
      </div>
    </aside>
  )
}
