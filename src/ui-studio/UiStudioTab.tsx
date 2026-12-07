import { createElement, useState } from 'react'
import {
  CHROME_CATALOG,
  ChromeId,
  resolveChrome,
  type ChromeMount,
} from '../app/ui/gameChrome/registry'
import './UiStudioTab.css'

/**
 * Thin UI Studio scaffold: gallery shell + token sheet + one registered chrome sample.
 * Full product polish is a later pass — keep this props-only / no rules imports.
 */
export function UiStudioTab() {
  const [mount, setMount] = useState<ChromeMount>('approved')

  return (
    <div className="ui-studio">
      <header className="ui-studio__header">
        <div>
          <h1 className="ui-studio__title">UI Studio</h1>
          <p className="ui-studio__lede">
            Gallery shell for props-only chrome. Gameplay keeps placeholders until a component is
            approved here.
          </p>
        </div>
        <label className="ui-studio__mount">
          Mount
          <select
            aria-label="Chrome mount"
            value={mount}
            onChange={(e) => setMount(e.target.value as ChromeMount)}
          >
            <option value="approved">Approved</option>
            <option value="placeholder">Placeholder</option>
          </select>
        </label>
      </header>

      <section className="ui-studio__section" aria-labelledby="ui-studio-tokens">
        <h2 id="ui-studio-tokens">Token sheet</h2>
        <p className="ui-studio__hint">
          Collection-scoped CSS variables (active theme class on Asset Studio root).
        </p>
        <ul className="ui-studio__swatches">
          {[
            ['--ui-gold', 'Gold'],
            ['--ui-gold-deep', 'Gold deep'],
            ['--ui-amber', 'Amber'],
            ['--ui-cream', 'Cream'],
            ['--ui-panel', 'Panel'],
            ['--ui-steel', 'Steel'],
            ['--ui-banner-red', 'Banner'],
            ['--ui-text', 'Text'],
          ].map(([name, label]) => (
            <li key={name} className="ui-studio__swatch">
              <span
                className="ui-studio__chip"
                style={{ background: `var(${name})` }}
                title={name}
              />
              <span className="ui-studio__swatch-label">
                {label}
                <code>{name}</code>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="ui-studio__section" aria-labelledby="ui-studio-registry">
        <h2 id="ui-studio-registry">Chrome registry</h2>
        <table className="ui-studio__table">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Kind</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {CHROME_CATALOG.map((entry) => (
              <tr key={entry.id}>
                <td>
                  <code>{entry.id}</code>
                </td>
                <td>{entry.kind}</td>
                <td>{entry.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="ui-studio__section" aria-labelledby="ui-studio-sample">
        <h2 id="ui-studio-sample">
          Sample · <code>{ChromeId.GameActionPanel}</code> / deploy confirm role
        </h2>
        <p className="ui-studio__hint">
          First registered chrome ID. Deploy confirm is a Gameplay adapter that feeds this panel.
        </p>
        <div className="ui-studio__stage" data-chrome-id={ChromeId.GameActionPanel}>
          {createElement(resolveChrome(ChromeId.GameActionPanel, mount), {
            title: 'DEPLOY GLADIATOR',
            ariaLabel: 'UI Studio deploy confirm sample',
            secondary: {
              label: 'Cancel',
              onClick: () => undefined,
            },
            primary: {
              label: 'Deploy',
              leading: '✓',
              onClick: () => undefined,
            },
          })}
        </div>
      </section>
    </div>
  )
}
