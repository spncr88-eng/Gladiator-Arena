import { GLADIATOR_MODELS, type MiniatureId } from './gladiatorModels'
import { TEAM_COLOR_NAMES, TEAM_IDS, type TeamId } from '../../data'

export type ArenaMiniatures = Record<TeamId, MiniatureId>
export function ArenaMiniaturePicker({ value, onChange }: {
  value: ArenaMiniatures; onChange: (value: ArenaMiniatures) => void
}) {
  return <section className="panel"><h2>Arena miniatures</h2>
    <p>Appearance only; prototype stats stay unchanged.</p>
    {TEAM_IDS.map(team => <label key={team} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, margin: '10px 0' }}>
      {TEAM_COLOR_NAMES[team]}<select aria-label={`Player ${team} miniature`} value={value[team]} onChange={event => onChange({ ...value, [team]: event.target.value as MiniatureId })}>
        {Object.keys(GLADIATOR_MODELS).map(id => <option key={id} value={id}>{id[0].toUpperCase() + id.slice(1)}</option>)}
      </select>
    </label>)}
  </section>
}
