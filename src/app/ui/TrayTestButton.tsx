import { useState } from 'react'
import type { TrayPreviewPlacement } from '../useTrayPreview'
import { selectTray, useTraySelection } from '../dice/floatingTray/traySelection'
import type { FloatingTrayVisual } from '../dice/floatingTray/tripoTrayVisual'
import './TrayTestButton.css'

export function TrayTestButton({ phase, disabled, onClick }: { phase: string; disabled: boolean; onClick: (placement: TrayPreviewPlacement) => void }) {
  const visual = useTraySelection()
  const [placement, setPlacement] = useState<TrayPreviewPlacement>('beside')
  const label = phase === 'preparing' ? 'Bringing trays in…' : phase === 'returning' ? 'Sending trays back…' :
    phase === 'attack' ? 'Send trays back' : 'Test trays: Bring in'
  return <div className="tray-test-controls">
    <select aria-label="Test tray placement" className="tray-test-button" value={placement} disabled={disabled || phase !== 'home'}
      onChange={event => setPlacement(event.target.value as TrayPreviewPlacement)}>
      <option value="original">Option 1 · Remembered position</option>
      <option value="beside">Option 2 · Beside gladiators</option>
    </select>
    <button type="button" className="tray-test-button" disabled={disabled} onClick={() => onClick(placement)}
      title="Preview both combat trays without spending resources or dealing damage.">{label}</button>
    <select aria-label="Tray model" className="tray-test-button" value={visual}
      onChange={event => selectTray(event.target.value as FloatingTrayVisual)}>
      <option value="original">Original tray</option>
      <option value="wooden">Wooden tray</option>
      <option value="tripo">Tripo — experimental</option>
    </select>
  </div>
}
