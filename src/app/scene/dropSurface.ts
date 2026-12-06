import * as THREE from 'three'
import { TABLE } from './TableSurface'

const cachedBounds = new WeakMap<THREE.Mesh, { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; box: THREE.Box3 }>()

/** Reject movable pieces and distant geometry before doing triangle intersection. */
export function dropSurfaceY(scene: THREE.Object3D, x: number, z: number): number {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 15, z), new THREE.Vector3(0, -1, 0))
  const candidates: { mesh: THREE.Mesh; top: number }[] = []
  const visit = (object: THREE.Object3D) => {
    if (!object.visible || object.userData.tabletopPiece) return
    if (object instanceof THREE.Mesh) {
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox()
      let cached = cachedBounds.get(object)
      if (!cached || cached.geometry !== object.geometry || !cached.matrix.equals(object.matrixWorld)) {
        cached = { geometry: object.geometry, matrix: object.matrixWorld.clone(), box: object.geometry.boundingBox!.clone().applyMatrix4(object.matrixWorld) }
        cachedBounds.set(object, cached)
      }
      const bounds = cached.box
      if (bounds.max.y >= TABLE.topY - .01 && bounds.min.y < 4 && ray.ray.intersectsBox(bounds)) candidates.push({mesh: object, top: Math.min(4, bounds.max.y)})
    }
    for (const child of object.children) visit(child)
  }
  visit(scene)
  candidates.sort((a,b) => b.top-a.top)
  let height: number = TABLE.topY
  const hits: THREE.Intersection[] = []
  for (const {mesh,top} of candidates) {
    if (top < height) break
    hits.length = 0
    ray.intersectObject(mesh, false, hits)
    const hit = hits.find(hit => hit.point.y >= TABLE.topY - .01 && hit.point.y < 4)
    if (hit) height = Math.max(height,hit.point.y)
  }
  return height
}
