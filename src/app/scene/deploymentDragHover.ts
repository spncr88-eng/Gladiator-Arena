/**
 * Shared drag→hex highlight for deployment.
 * Only a gladiator being dragged updates hover; bare mouse travel does not.
 * On drop, sticky occupied bridges React lag; suppressKey prevents the old hex from flashing.
 */

export type DeploymentDragHover = {
  /** Hex currently under the dragged miniature's base. */
  hoverKey: string | null
  /** Hex the miniature lifted from (suppress occupied glow while dragging). */
  sourceKey: string | null
}

type Listener = () => void

let drag: DeploymentDragHover | null = null
/** Stays lit as occupied until React occupiedKeys catches up. */
let pendingOccupiedKey: string | null = null
/** Former source hex — keep dark until React drops it from occupiedKeys. */
let suppressOccupiedKey: string | null = null
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener()
}

export function beginDeploymentDrag(sourceKey: string | null) {
  pendingOccupiedKey = null
  suppressOccupiedKey = sourceKey
  drag = { hoverKey: sourceKey, sourceKey }
  emit()
}

export function updateDeploymentDragHover(hoverKey: string | null) {
  if (!drag) return
  if (drag.hoverKey === hoverKey) return
  drag = { ...drag, hoverKey }
  emit()
}

/** Drop handoff: clear drag hover, keep new hex lit, keep old hex suppressed. */
export function commitDeploymentDrop(occupiedKey: string | null) {
  const from = drag?.sourceKey ?? suppressOccupiedKey
  drag = null
  pendingOccupiedKey = occupiedKey
  // Only suppress the previous hex when it differs from the new one.
  suppressOccupiedKey = from && from !== occupiedKey ? from : null
  emit()
}

export function clearDeploymentDragHover() {
  if (!drag && !pendingOccupiedKey && !suppressOccupiedKey) return
  drag = null
  pendingOccupiedKey = null
  suppressOccupiedKey = null
  emit()
}

/**
 * Clear sticky/suppress bridges once React occupiedKeys matches reality:
 * - pending is present in occupiedKeys
 * - suppressed old hex is gone from occupiedKeys
 */
export function clearPendingOccupiedIfMatched(occupiedKeys: ReadonlySet<string>) {
  let changed = false
  if (pendingOccupiedKey && occupiedKeys.has(pendingOccupiedKey)) {
    pendingOccupiedKey = null
    changed = true
  }
  if (suppressOccupiedKey && !occupiedKeys.has(suppressOccupiedKey)) {
    suppressOccupiedKey = null
    changed = true
  }
  if (changed) emit()
}

export function getDeploymentDragHover(): DeploymentDragHover | null {
  return drag
}

export function getPendingOccupiedKey(): string | null {
  return pendingOccupiedKey
}

export function getSuppressOccupiedKey(): string | null {
  return suppressOccupiedKey
}

export function subscribeDeploymentDragHover(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
