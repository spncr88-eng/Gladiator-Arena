/**
 * Shared drag→hex highlight for deployment.
 * Only a gladiator being dragged updates this; bare mouse travel does not.
 */

export type DeploymentDragHover = {
  /** Hex currently under the dragged miniature's base. */
  hoverKey: string | null
  /** Hex the miniature lifted from (suppress occupied glow while dragging). */
  sourceKey: string | null
}

type Listener = () => void

let state: DeploymentDragHover | null = null
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener()
}

export function beginDeploymentDrag(sourceKey: string | null) {
  state = { hoverKey: sourceKey, sourceKey }
  emit()
}

export function updateDeploymentDragHover(hoverKey: string | null) {
  if (!state) return
  if (state.hoverKey === hoverKey) return
  state = { ...state, hoverKey }
  emit()
}

export function clearDeploymentDragHover() {
  if (!state) return
  state = null
  emit()
}

export function getDeploymentDragHover(): DeploymentDragHover | null {
  return state
}

export function subscribeDeploymentDragHover(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
