import type { DieColor } from '../../../data'
import './AttackCommitChrome.css'
import { prepareAttackDiceLoadingSound } from '../../scene/attackDiceLoadingSound'

type PoolDie = { color: DieColor; count: number }

function SwordMark() {
  return (
    <svg className="attack-commit__sword" viewBox="0 0 24 24" aria-hidden focusable="false">
      <path
        fill="currentColor"
        d="M14.2 2.4 21.6 9.8l-1.7 1.7-2.2-2.2-7.2 7.2H7.2v-3.3l7.2-7.2-2.2-2.2 2-1.6z"
      />
      <path fill="currentColor" d="M4.2 17.2h3.4V20H6.4l-2.2 2v-2.2H4.2v-2.6z" />
    </svg>
  )
}

/**
 * Bottom bar once a legal target is chosen. The left side is the dice this
 * attack will roll; the right side commits it.
 */
export function AttackCommitChrome({
  dice,
  onAttack,
  action = 'attack',
}: {
  dice: readonly PoolDie[]
  onAttack: () => void
  /** End attack sends the tray back to its board. */
  action?: 'attack' | 'end'
}) {
  const faces = dice.flatMap((entry) =>
    Array.from({ length: entry.count }, () => entry.color),
  )
  const count = faces.length
  const countLabel = `${count} ${count === 1 ? 'die' : 'dice'}`

  return (
    <div className="attack-commit" role="region" aria-label={action === 'end' ? 'End attack' : 'Attack'}>
      <div className="attack-commit__frame">
        <div className="attack-commit__inner">
          <div className="attack-commit__pool">
            <p className="attack-commit__label">Attack pool</p>
            <div className="attack-commit__dice">
              {faces.map((color, index) => (
                <span
                  key={`${color}-${index}`}
                  className={`die-face attack-commit__die ${color}`}
                  aria-hidden
                >
                  <span className="attack-commit__pip" />
                </span>
              ))}
            </div>
            <p className="attack-commit__note">
              {action === 'end' ? 'Send the tray home' : `${countLabel} · Target confirmed`}
            </p>
          </div>
          <button type="button" className="attack-commit__strike" onClick={() => {
            if (action === 'attack') void prepareAttackDiceLoadingSound()
            onAttack()
          }}>
            <SwordMark />
            {action === 'end' ? 'End attack' : 'Attack'}
          </button>
        </div>
      </div>
    </div>
  )
}
