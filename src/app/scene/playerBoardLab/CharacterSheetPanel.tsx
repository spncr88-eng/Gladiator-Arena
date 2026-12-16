import type { Settings } from './layout'
import { characterSheet, TRAINING_CHOICES } from './characterSheet'
import { FOCUS_CONFIG } from '../../../data/focus'

export function CharacterSheet({ settings, onChange }: { settings: Settings; onChange: (patch: Partial<Settings>) => void }) {
  const sheet = characterSheet(settings), stamina = sheet.stamina
  return <section className="character-sheet" aria-label="Character sheet">
    <h3>Character sheet · {sheet.character.title}</h3>
    <p className="stamina-total" aria-live="polite">Stamina <strong>{stamina.current} / {stamina.max}</strong></p>
    <dl className="stamina-breakdown"><dt>{sheet.character.title}</dt><dd>{stamina.base}</dd><dt>Equipment</dt><dd>+{stamina.equipment}</dd><dt>Training &amp; Conditioning</dt><dd>+{stamina.conditioning}</dd></dl>
    <p className="hint">Equipped: {sheet.equipment.map(c => c.title).join(', ')}.</p>
    <details><summary>Training &amp; Conditioning</summary>
      {TRAINING_CHOICES.map(c => <label className="training-choice" key={c.id}><input type="checkbox" checked={settings.training.includes(c.id)} onChange={e => onChange({training: e.target.checked ? [...settings.training, c.id] : settings.training.filter(id => id !== c.id)})}/><span>{c.title}<small>{c.text[c.text.length - 1]}</small></span></label>)}
    </details>
    <label className="slider"><span>Available stamina <output>{stamina.current}</output></span><input aria-label="Available stamina" type="range" min={0} max={stamina.max} step={1} value={stamina.current} onChange={e => onChange({staminaSpent: stamina.max - Number(e.target.value)})}/></label>
    <label className="slider"><span>Available Focus <output>{settings.focusAvailable}</output></span><input aria-label="Available Focus" type="range" min={0} max={FOCUS_CONFIG.maximum} step={1} value={settings.focusAvailable} onChange={e => onChange({focusAvailable: Number(e.target.value)})}/></label>
    <p className="hint">Combat testing starts at {FOCUS_CONFIG.playtestStart} Focus. Attacking grants {FOCUS_CONFIG.generation.attacking}; defending grants {FOCUS_CONFIG.generation.defending} after resolution, plus explicit ability bonuses. Focus Conditioning grants a die, not stored Focus.</p>
    <button onClick={() => onChange({staminaSpent: 0})}>Restore stamina</button>
    <p className="hint">Maximum stamina stays at {stamina.max}, even when stamina is spent.</p>
  </section>
}
