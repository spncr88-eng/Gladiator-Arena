import * as THREE from 'three'

const seats = new WeakMap<THREE.Mesh, { position: THREE.Vector3; quaternion: THREE.Quaternion }>()
function visitDice(root: THREE.Object3D, visit: (mesh: THREE.Mesh) => void) {
  if (root instanceof THREE.Mesh && root.userData.rollNormals?.length) { visit(root); return }
  root.children.forEach(child => visitDice(child, visit))
}

/** Capture before the first manipulation; later rolls must not replace the socket fit. */
export function rememberDieSeats(root: THREE.Object3D) {
  visitDice(root, mesh => {
    if (!seats.has(mesh)) seats.set(mesh, { position: mesh.position.clone(), quaternion: mesh.quaternion.clone() })
  })
}
export function restoreDieSeats(root: THREE.Object3D) {
  visitDice(root, mesh => {
    const seat = seats.get(mesh)
    if (seat) { mesh.position.copy(seat.position); mesh.quaternion.copy(seat.quaternion) }
  })
}

/** Actual hull vertices include the current rotation, model scale and board transform. */
export function dieBottomWorld(root: THREE.Object3D): number | undefined {
  root.updateWorldMatrix(true, true)
  const point = new THREE.Vector3()
  let bottom = Infinity
  visitDice(root, mesh => {
    const positions = mesh.geometry.getAttribute('position')
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld)
      bottom = Math.min(bottom, point.y)
    }
  })
  return Number.isFinite(bottom) ? bottom : undefined
}

export function groundedPieceY(root: THREE.Object3D, surface: number) {
  const bottom = dieBottomWorld(root)
  return surface + .008 - (bottom === undefined ? 0 : bottom - root.getWorldPosition(new THREE.Vector3()).y)
}
