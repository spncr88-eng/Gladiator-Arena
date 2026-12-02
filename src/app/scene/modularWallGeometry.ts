import * as THREE from 'three'

/** Presentation-only replacement of three far-side bays. Board geometry is untouched. */
export function modularWallTestEnabled() {
  return typeof window === 'undefined' || new URLSearchParams(window.location.search).get('walls') !== 'original'
}

/** Trim old decorative meshes beneath the test, including the old end piers.
 * Work on a copy: useGLTF's cached source geometry must remain intact for A/B.
 */
export function trimOriginalWall(mesh: THREE.Mesh): THREE.BufferGeometry {
  const geometry = mesh.geometry.clone()
  const position = geometry.getAttribute('position')
  const originalIndex = geometry.getIndex()
  const count = originalIndex?.count ?? position.count
  const kept: number[] = []
  const center = new THREE.Vector3()
  const point = new THREE.Vector3()
  for (let i = 0; i < count; i += 3) {
    const indices = [0, 1, 2].map((j) => originalIndex ? originalIndex.getX(i + j) : i + j)
    center.set(0, 0, 0)
    for (const index of indices) center.add(point.fromBufferAttribute(position, index))
    center.multiplyScalar(1 / 3).applyMatrix4(mesh.matrixWorld)
    const angle = Math.atan2(-center.z, center.x)
    // End pillars conceal this coarse trim. Never apply to tiles/terrain/heroes.
    if (angle < 100 * Math.PI / 180 || angle > 170 * Math.PI / 180) kept.push(...indices)
  }
  geometry.setIndex(kept)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
