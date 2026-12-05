import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createGrabAnchor } from './grabAnchor'

describe('lifted grab anchor', () => {
  for (const view of [[0, 8, 15], [10, 25, 12]]) {
    it(`keeps a grabbed shoulder under the cursor at camera ${view}`, () => {
      const camera = new THREE.PerspectiveCamera(40, 1.5, 0.1, 100)
      camera.position.set(view[0], view[1], view[2]); camera.lookAt(0, 0, 0); camera.updateMatrixWorld()
      const origin = { x: 1, z: 2 }, hit = new THREE.Vector3(1.2, 1.7, 2.1)
      const anchor = createGrabAnchor(hit, origin, 0.8)
      for (const cursor of [hit.clone().project(camera), new THREE.Vector3(-0.3, 0.1, 0)]) {
        const ray = new THREE.Raycaster()
        ray.setFromCamera(new THREE.Vector2(cursor.x, cursor.y), camera)
        const point = ray.ray.intersectPlane(anchor.plane, new THREE.Vector3())!
        const base = { x: point.x + anchor.offset.x, z: point.z + anchor.offset.z }
        const grabbedPoint = new THREE.Vector3(base.x + hit.x - origin.x, hit.y + 0.8, base.z + hit.z - origin.z).project(camera)
        expect(grabbedPoint.x).toBeCloseTo(cursor.x, 8)
        expect(grabbedPoint.y).toBeCloseTo(cursor.y, 8)
      }
    })
  }
})
