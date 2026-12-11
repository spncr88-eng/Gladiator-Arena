import { useSyncExternalStore } from 'react'
import { getTableFinishId, setTableFinish, subscribeTableFinish } from '../scene/tableFinishChoice'
import { TABLE_FINISHES } from '../scene/tableFinishes'
import './TableFinishPanel.css'

/** Switch the gaming table among the photographed finishes. */
export function TableFinishPanel() {
  const id = useSyncExternalStore(subscribeTableFinish, getTableFinishId)
  return (
    <div className="table-finish" role="group" aria-label="Table surface">
      <span className="table-finish__label">Table</span>
      {TABLE_FINISHES.map((finish) => (
        <button
          key={finish.id}
          type="button"
          aria-pressed={id === finish.id}
          title={finish.name}
          onClick={() => setTableFinish(finish.id)}
        >
          <i style={{ background: finish.swatch }} />
          {finish.label}
        </button>
      ))}
    </div>
  )
}
