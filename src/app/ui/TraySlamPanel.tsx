import { useState } from 'react'
import { DEFAULT_TRAY_SLAM, slamDuration, type TraySlamSettings } from '../scene/traySlam'
import './TraySlamPanel.css'

const controls = [
  ['height', 'Drop height', 1, 22, .25, ' units'],
  ['descentMs', 'Descent', 120, 600, 5, ' ms'],
  ['intensity', 'Impact intensity', 0, 2, .05, '×'],
  ['recoil', 'Recoil', 0, .12, .005, ' units'],
  ['shakePx', 'Camera shake', 0, 6, .1, ' px'],
  ['staggerMs', 'Stagger', 0, 200, 5, ' ms'],
] as const

export function TraySlamPanel({ active, disabled, onDrop }: {
  active: boolean; disabled: boolean; onDrop: (settings: TraySlamSettings) => void
}) {
  const [settings, setSettings] = useState(DEFAULT_TRAY_SLAM)
  const [open, setOpen] = useState(false)
  return <div className="tray-slam">
    <button type="button" className="tray-test-button" disabled={disabled}
      onClick={() => onDrop(settings)}>{active ? 'Replay slam' : 'Test slam'}</button>
    <button type="button" className="tray-test-button" aria-expanded={open}
      onClick={() => setOpen(!open)}>Tune slam {open ? '−' : '+'}</button>
    {open && <section aria-label="Slam preview settings">
      <div className="tray-slam-heading"><strong>Preview only · {slamDuration(settings)} ms</strong>
        <button type="button" onClick={() => setSettings(DEFAULT_TRAY_SLAM)}>Reset sliders</button>
      </div>
      {controls.map(([key, label, min, max, step, unit]) =>
        <label key={key}>{label}<span>{settings[key]}{unit}</span>
          <input type="range" aria-label={label} aria-valuetext={settings[key] + unit}
            value={settings[key]} min={min} max={max} step={step}
            onChange={event => setSettings({ ...settings, [key]: event.target.valueAsNumber })}/>
        </label>)}
    </section>}
  </div>
}
