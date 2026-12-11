import { useState, useSyncExternalStore } from 'react'
import {
  CURRENT_GLIDE_FEEL,
  EXPERIMENT_GLIDE_FEEL,
  getTrayMomentum,
  setTrayMomentum,
  subscribeTrayMomentum,
  type TrayMomentumTuning,
} from '../scene/trayGlide'
import './TrayGlidePanel.css'

const SLIDERS: {
  key: 'sampleWindow' | 'velocityMultiplier' | 'glideDuration' | 'minReleaseSpeed' | 'maxReleaseSpeed'
  label: string
  min: number
  max: number
  step: number
  digits: number
}[] = [
  { key: 'sampleWindow', label: 'Sample', min: 0.02, max: 0.3, step: 0.01, digits: 2 },
  { key: 'velocityMultiplier', label: 'Inherit', min: 0, max: 1, step: 0.01, digits: 2 },
  { key: 'glideDuration', label: 'Full throw', min: 0.3, max: 3, step: 0.05, digits: 2 },
  { key: 'minReleaseSpeed', label: 'Still below', min: 0, max: 4, step: 0.05, digits: 2 },
  { key: 'maxReleaseSpeed', label: 'Max speed', min: 4, max: 48, step: 1, digits: 0 },
]

const CURVES: { exponent: number; label: string }[] = [
  { exponent: 2, label: 'Cubic 2.0' },
  { exponent: 1.5, label: 'Hybrid 1.5' },
  { exponent: 1, label: 'Pool ball 1.0' },
]

function sameFeel(settings: TrayMomentumTuning, feel: Partial<TrayMomentumTuning>): boolean {
  return (Object.keys(feel) as (keyof TrayMomentumTuning)[]).every((key) => settings[key] === feel[key])
}

/** Live knobs for the floating tray's release coast. */
export function TrayGlidePanel() {
  const settings = useSyncExternalStore(subscribeTrayMomentum, getTrayMomentum)
  const [open, setOpen] = useState(false)
  const current = sameFeel(settings, CURRENT_GLIDE_FEEL)
  const experiment = sameFeel(settings, EXPERIMENT_GLIDE_FEEL)
  return (
    <div className="tray-glide">
      <button type="button" aria-pressed={open} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Tray glide
      </button>
      {open && (
        <div className="tray-glide__panel" role="group" aria-label="Tray glide">
          <div className="tray-glide__choices" role="group" aria-label="Glide mode">
            <button type="button" aria-pressed={current} onClick={() => setTrayMomentum(CURRENT_GLIDE_FEEL)}>
              Current glide
            </button>
            <button type="button" aria-pressed={experiment} onClick={() => setTrayMomentum(EXPERIMENT_GLIDE_FEEL)}>
              Experiment
            </button>
          </div>
          <span className="tray-glide__label">Deceleration</span>
          <div className="tray-glide__choices" role="group" aria-label="Deceleration">
            {CURVES.map((curve) => (
              <button
                key={curve.exponent}
                type="button"
                aria-pressed={settings.decelExponent === curve.exponent}
                onClick={() => setTrayMomentum({ decelExponent: curve.exponent })}
              >
                {curve.label}
              </button>
            ))}
          </div>
          <label>
            <span>Throw response · {settings.throwResponse.toFixed(2)}</span>
            <input
              aria-label="Throw response"
              type="range"
              min={1}
              max={2.5}
              step={0.05}
              value={settings.throwResponse}
              onChange={(event) => setTrayMomentum({ throwResponse: Number(event.target.value) })}
            />
          </label>
          <button
            type="button"
            aria-pressed={settings.swipeEnabled}
            onClick={() => setTrayMomentum({ swipeEnabled: !settings.swipeEnabled })}
          >
            {settings.swipeEnabled ? 'Swipe bonus: on' : 'Swipe bonus: off'}
          </button>
          <label>
            <span>Swipe bonus · {Math.round(settings.swipeBonus * 100)}%</span>
            <input
              aria-label="Swipe bonus"
              type="range"
              min={0}
              max={0.4}
              step={0.01}
              value={settings.swipeBonus}
              onChange={(event) => setTrayMomentum({ swipeBonus: Number(event.target.value) })}
            />
          </label>
          <label>
            <span>Full swipe · {settings.swipeReach.toFixed(1)}</span>
            <input
              aria-label="Full swipe"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={settings.swipeReach}
              onChange={(event) => setTrayMomentum({ swipeReach: Number(event.target.value) })}
            />
          </label>
          {SLIDERS.map((slider) => {
            const value = settings[slider.key]
            return (
              <label key={slider.key}>
                <span>
                  {slider.label} · {typeof value === 'number' ? value.toFixed(slider.digits) : value}
                </span>
                <input
                  aria-label={slider.label}
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={Number(value)}
                  onChange={(event) => setTrayMomentum({ [slider.key]: Number(event.target.value) })}
                />
              </label>
            )
          })}
          <button
            type="button"
            aria-pressed={settings.snapDirections}
            onClick={() => setTrayMomentum({ snapDirections: !settings.snapDirections })}
          >
            {settings.snapDirections ? 'Directions: snapped' : 'Directions: free'}
          </button>
          <p>
            The tray stays on the pointer. Let go while it is moving and it coasts. A stopped mouse stays put.
            Current glide is the cubic coast. Experiment starts on hybrid deceleration and a 1.5 throw response, with the swipe bonus still off.
          </p>
          <p>
            Cubic, hybrid, and pool ball cover the same distance for the same throw. Hybrid and pool ball keep more speed through the middle, so the opening is a little calmer.
            Throw response at 1 follows mouse speed directly. Higher values make a medium push travel farther, and a max-speed flick still ends in the same place.
          </p>
          <p>
            Swipe bonus, once on, adds up to that much speed when the recent push was long and steady in the release direction.
            A short flick at the same speed gets less. Full swipe is the push distance that earns the whole bonus. It never starts a coast by itself.
          </p>
        </div>
      )}
    </div>
  )
}
