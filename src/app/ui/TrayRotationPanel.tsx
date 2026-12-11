import { useSyncExternalStore } from 'react'
import {
  getTrayRotationSnapshot,
  lockDefaultTrayRotation,
  pressFinalTrayRotation,
  pushNextTrayRotation,
  subscribeTrayRotation,
  toggleTraySetup,
} from '../scene/trayRotation'
import './TrayRotationPanel.css'

function statusText(stops: number, finalized: boolean): string {
  if (stops === 0) return 'Turn the tray, then lock that pose as the default.'
  if (!finalized) {
    const extra = stops - 1
    return extra === 0
      ? 'Default locked. Turn with E, then press Next for each stop.'
      : `Default locked · ${extra} ${extra === 1 ? 'stop' : 'stops'}. Press Final rotation on the last one.`
  }
  return 'Final stop locked. Press Final rotation again to face the default. E steps through the stops and comes back.'
}

/** Pose the attack tray’s Q / E stops: default, each Next turn, then a final wrap. */
export function TrayRotationPanel() {
  const { cycle, setupOpen } = useSyncExternalStore(subscribeTrayRotation, getTrayRotationSnapshot)
  const ready = cycle.stops.length > 0
  return (
    <div className="tray-rotation">
      <button type="button" aria-pressed={setupOpen} onClick={toggleTraySetup}>
        Tray rotation
      </button>
      {setupOpen && (
        <div className="tray-rotation__panel" role="group" aria-label="Tray rotation">
          <p>{statusText(cycle.stops.length, cycle.finalized)}</p>
          <div className="tray-rotation__actions">
            <button type="button" onClick={lockDefaultTrayRotation}>Lock default</button>
            <button type="button" onClick={pushNextTrayRotation} disabled={!ready || cycle.finalized}>
              Next
            </button>
            <button type="button" onClick={pressFinalTrayRotation} disabled={!ready && !cycle.finalized}>
              Final rotation
            </button>
          </div>
          <p>Hover the tray. E turns it, Shift+wheel nudges it. Lock default again to start over.</p>
        </div>
      )}
    </div>
  )
}
