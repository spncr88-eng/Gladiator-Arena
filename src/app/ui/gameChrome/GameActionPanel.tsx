import type { ReactNode } from 'react'
import { GladiatorHelmetCrest, LaurelWreath, RedBanner } from './crests'
import './GameActionPanel.css'

export type GameActionButton = {
  label: string
  onClick: () => void
  disabled?: boolean
  /** Shown before primary label (e.g. checkmark). */
  leading?: ReactNode
}

type Props = {
  title: string
  secondary: GameActionButton
  primary: GameActionButton
  /** Optional aria label for the region. */
  ariaLabel?: string
}

/**
 * Reusable bottom-center Roman action chrome (deploy / move / attack / ready…).
 * Visual language: dark metal, gold bevel, red banners, helmet crest.
 */
export function GameActionPanel({
  title,
  secondary,
  primary,
  ariaLabel,
}: Props) {
  return (
    <div className="game-action-chrome" role="region" aria-label={ariaLabel ?? title}>
      <div className="game-action-chrome__stage">
        <RedBanner className="game-action-chrome__banner game-action-chrome__banner--left" side="left" />
        <RedBanner className="game-action-chrome__banner game-action-chrome__banner--right" side="right" />

        <div className="game-action-chrome__crest" aria-hidden>
          <LaurelWreath className="game-action-chrome__laurel" />
          <GladiatorHelmetCrest className="game-action-chrome__helmet" />
          <LaurelWreath className="game-action-chrome__laurel" flip />
        </div>

        <div className="game-action-chrome__peak" aria-hidden />

        <div className="game-action-chrome__panel">
          <div className="game-action-chrome__inner">
            <h2 className="game-action-chrome__title">{title}</h2>
            <div className="game-action-chrome__rule">
              <span className="game-action-chrome__diamond" />
            </div>
            <div className="game-action-chrome__actions">
              <button
                type="button"
                className="game-action-btn game-action-btn--secondary"
                disabled={secondary.disabled}
                onClick={secondary.onClick}
              >
                {secondary.label}
              </button>
              <button
                type="button"
                className="game-action-btn game-action-btn--primary"
                disabled={primary.disabled}
                onClick={primary.onClick}
              >
                {primary.leading != null && (
                  <span className="game-action-btn__check">{primary.leading}</span>
                )}
                {primary.label}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
