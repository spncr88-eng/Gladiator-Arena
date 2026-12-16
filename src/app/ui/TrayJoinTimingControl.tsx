import { useId, useState } from 'react'
import { getTrayJoinOffset, saveTrayJoinOffset, setTrayJoinOffset,
  TRAY_JOIN_OFFSET_MIN, TRAY_JOIN_OFFSET_MAX } from '../scene/trayJoinSettings'

export function TrayJoinTimingControl() {
  const id = useId()
  const [offset, setOffset] = useState(getTrayJoinOffset)
  const [status, setStatus] = useState('Adjust, then test the trays.')
  const timing = offset === 0 ? 'At the lock' : `${Math.abs(offset).toFixed(2)} s ${offset < 0 ? 'before' : 'after'} the lock`
  return <details className="tray-join-timing" open>
    <summary>Join sound timing</summary>
    <label htmlFor={id}>{timing}</label>
    <input id={id} type="range" aria-label="Join sound timing" aria-valuetext={timing}
      min={TRAY_JOIN_OFFSET_MIN} max={TRAY_JOIN_OFFSET_MAX} step={0.01} value={offset}
      onChange={event => {
        setOffset(setTrayJoinOffset(Number(event.target.value)))
        setStatus('Previewing · not saved yet')
      }}/>
    <div className="tray-join-timing-scale"><span>Earlier</span><span>Later</span></div>
    <button type="button" onClick={() => setStatus(saveTrayJoinOffset()
      ? 'Saved on this browser.' : 'Could not save. Timing works until refresh.')}>Save timing</button>
    <p role="status">{status}</p>
  </details>
}
