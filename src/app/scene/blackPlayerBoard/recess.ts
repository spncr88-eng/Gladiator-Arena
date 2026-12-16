import * as THREE from 'three'
import { recessShift } from './recessMath.mjs'

/** Mutates only the preview's cloned geometry, never the cached/source GLB. */
export function lowerScreenRecess(geometry: THREE.BufferGeometry, localToBoard: THREE.Matrix4) {
  const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal')
  const linear = new THREE.Matrix3().setFromMatrix4(localToBoard)
  const up = new THREE.Vector3(0, 1, 0).applyMatrix3(linear.clone().invert())
  const gradientToLocal = linear.clone().transpose()
  const point = new THREE.Vector3(), normal = new THREE.Vector3(), gradient = new THREE.Vector3()
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(localToBoard)
    const change = recessShift(point.x, point.y, point.z)
    if (!change) continue
    point.fromBufferAttribute(positions, i).addScaledVector(up, change.offset)
    positions.setXYZ(i, point.x, point.y, point.z)
    if (normals) {
      gradient.fromArray(change.gradient).applyMatrix3(gradientToLocal)
      normal.fromBufferAttribute(normals, i)
      // Inverse-transpose of I + up * gradient, preserving authored normals.
      normal.addScaledVector(gradient, -normal.dot(up) / (1 + gradient.dot(up))).normalize()
      normals.setXYZ(i, normal.x, normal.y, normal.z)
    }
  }
  positions.needsUpdate = true
  if (normals) normals.needsUpdate = true
}
