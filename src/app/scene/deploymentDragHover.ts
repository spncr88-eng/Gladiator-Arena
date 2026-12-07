/**
 * Shared drag→hex highlight for deployment.
 * Only a gladiator being dragged updates hover; bare mouse travel does not.
 * On drop, a sticky occupied key bridges the React state lag so the rim snaps on immediately.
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
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener()
}

export function beginDeploymentDrag(sourceKey: string | null) {
  pendingOccupiedKey = null
  drag = { hoverKey: sourceKey, sourceKey }
  emit()
}

export function updateDeploymentDragHover(hoverKey: string | null) {
  if (!drag) return
  if (drag.hoverKey === hoverKey) return
  drag = { ...drag, hoverKey }
  emit()
}

/** Drop handoff: clear drag hover and keep this hex occupied until state updates. */
export function commitDeploymentDrop(occupiedKey: string | null) {
  drag = null
  pendingOccupiedKey = occupiedKey
  emit()
}

export function clearDeploymentDragHover() {
  if (!drag && !pendingOccupiedKey) return
  drag = null
  pendingOccupiedKey = null
  emit()
}

/** Once React occupiedKeys includes the sticky hex, drop the bridge. */
export function clearPendingOccupiedIfMatched(occupiedKeys: ReadonlySet<string>) {
  if (!pendingOccupiedKey) return
  if (!occupiedKeys.has(pendingOccupiedKey)) return
  pendingOccupiedKey = null
  emit()
}

export function getDeploymentDragHover(): DeploymentDragHover | null {
  return drag
}

export function getPendingOccupiedKey(): string | null {
  return pendingOccupiedKey
}

export function subscribeDeploymentDragHover(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
