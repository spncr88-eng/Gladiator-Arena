import { LIGHTING_MAX, LIGHTING_MIN, setLightingBrightness, useLightingBrightness } from '../scene/lighting/lightingPreference'

export function LightingControls() {
  const brightness = useLightingBrightness()
  return <section className="panel" aria-label="Table lighting">
    <h2>Lighting</h2>
    <label htmlFor="table-brightness" className="stat-row">Brightness <output>{brightness}%</output></label>
    <input id="table-brightness" type="range" min={LIGHTING_MIN} max={LIGHTING_MAX} step={5}
      value={brightness} aria-valuetext={`${brightness}%`} style={{ width: '100%' }}
      onChange={event => setLightingBrightness(event.currentTarget.valueAsNumber)}/>
    <div className="stat-row"><span className="muted tiny">Dimmer ↔ Brighter</span>
      <button type="button" className="reset-link" onClick={() => setLightingBrightness(100)}>Reset lighting</button>
    </div>
    <p className="muted tiny">Saved on this device. Card artwork stays clear.</p>
  </section>
}
