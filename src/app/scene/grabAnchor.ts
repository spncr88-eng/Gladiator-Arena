import * as THREE from 'three'

/** Track the clicked point at its lifted height, not a ray intersection on the floor. */
export function createGrabAnchor(hit: THREE.Vector3, origin: { x: number; z: number }, lift: number) {
  return {
    plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -(hit.y + lift)),
    offset: { x: origin.x - hit.x, z: origin.z - hit.z },
  }
}
