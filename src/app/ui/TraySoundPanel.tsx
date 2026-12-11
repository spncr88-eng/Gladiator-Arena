import { useState } from 'react'
import { ATTACK_TRAY_FLIGHT_SECONDS } from '../scene/attackTrayFlight'
import {
  getTraySoundSettings,
  nextXMotionClip,
  RETURN_WHOOSH_TRIM_MAX,
  setTraySoundSettings,
  X_MOTION_LABELS,
  X_MOTION_ORDER,
  X_MOTION_TRIM_MAX,
  type TraySoundSettings,
  type XMotionClip,
} from '../scene/trayFlySound'

const FLIGHT_SECONDS = ATTACK_TRAY_FLIGHT_SECONDS

function percent(volume: number): string {
  return `${Math.round(volume * 100)}%`
}

/** Volume and start time for the lift boom and the inward whoosh. */
export function TraySoundPanel() {
  const [sound, setSound] = useState<TraySoundSettings>(getTraySoundSettings)
  const change = (patch: Partial<TraySoundSettings>) => {
    setSound(setTraySoundSettings(patch))
  }
  const xClip: XMotionClip = (X_MOTION_ORDER as readonly string[]).includes(sound.xClip) ? sound.xClip : 'deep'
  const xTrim = sound.xTrim?.[xClip] ?? 0
  return (
    <details style={{ position: 'relative' }}>
      <summary style={{ cursor: 'pointer', color: '#d9bd80' }}>Tray sound</summary>
      <div className="panel" style={{ position: 'absolute', right: 0, top: 28, width: 270, zIndex: 20, background: '#211e18' }}>
        <label style={{ display: 'block' }}>
          Lift off · {percent(sound.liftVolume)}
          <input
            aria-label="Lift off volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.liftVolume}
            onChange={(event) => change({ liftVolume: Number(event.target.value) })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          Lift off starts · {sound.liftStart.toFixed(2)}s
          <input
            aria-label="Lift off start"
            type="range"
            min={0}
            max={FLIGHT_SECONDS}
            step={0.01}
            value={sound.liftStart}
            onChange={(event) => change({ liftStart: Number(event.target.value) })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          Inward whoosh · {percent(sound.flyVolume)}
          <input
            aria-label="Inward whoosh volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.flyVolume}
            onChange={(event) => change({ flyVolume: Number(event.target.value) })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          Inward whoosh starts · {sound.flyStart.toFixed(2)}s
          <input
            aria-label="Inward whoosh start"
            type="range"
            min={0}
            max={FLIGHT_SECONDS}
            step={0.01}
            value={sound.flyStart}
            onChange={(event) => change({ flyStart: Number(event.target.value) })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          Return whoosh starts · {sound.flyBackStart.toFixed(2)}s
          <input
            aria-label="Return whoosh start"
            type="range"
            min={0}
            max={FLIGHT_SECONDS}
            step={0.01}
            value={sound.flyBackStart}
            onChange={(event) => change({ flyBackStart: Number(event.target.value) })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          Return whoosh trim · {sound.flyBackTrim.toFixed(2)}s
          <input
            aria-label="Return whoosh trim"
            type="range"
            min={0}
            max={RETURN_WHOOSH_TRIM_MAX}
            step={0.01}
            value={sound.flyBackTrim}
            onChange={(event) => change({ flyBackTrim: Number(event.target.value) })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          X sound · {percent(sound.xVolume)}
          <input
            aria-label="X sound volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.xVolume}
            onChange={(event) => change({ xVolume: Number(event.target.value) })}
          />
        </label>
        <button
          type="button"
          aria-label="X sound clip"
          style={{ marginTop: 12, cursor: 'pointer' }}
          onClick={() => change({ xClip: nextXMotionClip(xClip) })}
        >
          X sound · {X_MOTION_LABELS[xClip]}
        </button>
        <label style={{ display: 'block', marginTop: 12 }}>
          X trim · {xTrim.toFixed(2)}s
          <input
            aria-label="X sound trim"
            type="range"
            min={0}
            max={X_MOTION_TRIM_MAX[xClip]}
            step={0.01}
            value={xTrim}
            onChange={(event) => change({ xTrim: { ...sound.xTrim, [xClip]: Number(event.target.value) } })}
          />
        </label>
        <label style={{ display: 'block', marginTop: 12 }}>
          Landing · {percent(sound.landVolume)}
          <input
            aria-label="Landing volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.landVolume}
            onChange={(event) => change({ landVolume: Number(event.target.value) })}
          />
        </label>
        <p style={{ fontSize: 12 }}>Trim cuts the opening of that clip, so the sound itself starts sooner. Lift off and the inward whoosh play on the way in, and again when a tray on the stone flies home. A hovering tray keeps the return whoosh, and its landing starts as it begins to drop. X sound plays the moment X lifts the tray or starts it downward. Times are seconds after that flight begins. Zero volume is silent.</p>
      </div>
    </details>
  )
}
