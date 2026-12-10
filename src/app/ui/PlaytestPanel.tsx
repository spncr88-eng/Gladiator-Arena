import type { GoldDistributionId, RedDistributionId } from '../../data'
import { GOLD_DISTRIBUTION_LABELS } from '../../data'
import type { PlaytestState } from '../../rules'

type Props = {
  playtest: PlaytestState
  onDistribution: (d: RedDistributionId) => void
  onGoldDistribution: (d: GoldDistributionId) => void
  onRedCount: (n: number) => void
  onBlueCount: (n: number) => void
  onBlackCount: (n: number) => void
  onGreenCount: (n: number) => void
  onWoodCount: (n: number) => void
  onBronzeCount: (n: number) => void
  onSilverCount: (n: number) => void
  onGoldCount: (n: number) => void
}

const TABLE_BLURBS: Record<RedDistributionId, string> = {
  C: 'C: 3 blank · 2 hit · 2 double · 1 crit',
  D: 'D: 2 blank · 3 hit · 2 double · 1 crit',
  E: 'E (default): 3 blank · 1 hit · 3 double · 1 crit · avg 1.0',
}

export function PlaytestPanel({
  playtest,
  onDistribution,
  onGoldDistribution,
  onRedCount,
  onBlueCount,
  onBlackCount,
  onGreenCount,
  onWoodCount,
  onBronzeCount,
  onSilverCount,
  onGoldCount,
}: Props) {
  return (
    <aside className="panel">
      <h2>Playtest</h2>
      <p className="muted tiny">
        Offensive + armor pool counts · red/gold table options.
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

      <div className="stat-row">
        <span className="label">Gold table</span>
        <span className="value toggle-row">
          {(['doubleHeavy', 'singleHeavy'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={
                playtest.goldDistribution === id ? 'chip active' : 'chip'
              }
              onClick={() => onGoldDistribution(id)}
            >
              {id === 'doubleHeavy' ? 'A' : 'B'}
            </button>
          ))}
        </span>
      </div>
      <p className="muted tiny">
        {GOLD_DISTRIBUTION_LABELS[playtest.goldDistribution]}
      </p>

      <p className="muted tiny">
        Black Martial: 1 blank · 6 hit · 1 crit · avg 0.875
      </p>
      <p className="muted tiny">
        Blue Finesse: 2 Recover · 2 Precision · 2 Kick · 1 Sand · 1 Instinct
      </p>
      <p className="muted tiny">
        Green Mastery: 2 Reroll · 2 Lock · 2 Commit · 1 Special · 1 Wild
      </p>
      <p className="muted tiny">
        Wood 4/4/0 · Bronze 3/5/0 · Iron 2/6/0 · Steel 1/6/1
      </p>

      <div className="muted tiny" style={{ marginTop: '0.35rem' }}>
        Offensive
      </div>
      {(
        [
          ['Red', playtest.redDiceCount, onRedCount, 'die-red'],
          ['Black', playtest.blackDiceCount, onBlackCount, 'die-black'],
          ['Blue', playtest.blueDiceCount, onBlueCount, 'die-blue'],
          ['Green', playtest.greenDiceCount, onGreenCount, 'die-green'],
        ] as const
      ).map(([label, value, onCount, cls]) => (
        <div className="stat-row" key={label}>
          <span className={`label ${cls}`}>{label}</span>
          <span className="value toggle-row">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={value === n ? 'chip active' : 'chip'}
                onClick={() => onCount(n)}
              >
                {n}
              </button>
            ))}
          </span>
        </div>
      ))}

      <div className="muted tiny" style={{ marginTop: '0.35rem' }}>
        Armor
      </div>
      {(
        [
          ['Wood', playtest.woodDiceCount, onWoodCount, 'die-wood'],
          ['Bronze', playtest.bronzeDiceCount, onBronzeCount, 'die-bronze'],
          ['Iron', playtest.silverDiceCount, onSilverCount, 'die-iron'],
          ['Steel', playtest.goldDiceCount, onGoldCount, 'die-steel'],
        ] as const
      ).map(([label, value, onCount, cls]) => (
        <div className="stat-row" key={label}>
          <span className={`label ${cls}`}>{label}</span>
          <span className="value toggle-row">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={value === n ? 'chip active' : 'chip'}
                onClick={() => onCount(n)}
              >
                {n}
              </button>
            ))}
          </span>
        </div>
      ))}
    </aside>
  )
}
