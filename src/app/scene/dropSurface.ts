import * as THREE from 'three'
import { TABLE } from './TableSurface'

/** Reject movable pieces and distant geometry before doing triangle intersection. */
export function dropSurfaceY(scene: THREE.Object3D, x: number, z: number): number {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 15, z), new THREE.Vector3(0, -1, 0))
  const bounds = new THREE.Box3()
  const candidates: THREE.Object3D[] = []
  const visit = (object: THREE.Object3D) => {
    if (!object.visible || object.userData.tabletopPiece) return
    if (object instanceof THREE.Mesh) {
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox()
      bounds.copy(object.geometry.boundingBox!).applyMatrix4(object.matrixWorld)
      if (bounds.max.y >= TABLE.topY - .01 && bounds.min.y < 4 && ray.ray.intersectsBox(bounds)) candidates.push(object)
    }
    for (const child of object.children) visit(child)
  }
  visit(scene)
  return ray.intersectObjects(candidates, false).find(hit => hit.point.y >= TABLE.topY - .01 && hit.point.y < 4)?.point.y ?? TABLE.topY
}
