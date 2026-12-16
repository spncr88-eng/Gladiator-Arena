import * as THREE from 'three'
import type { FloatingTrayParams } from './floatingTrayTypes'

export const WOODEN_TRAY_URL = '/models/props/floating-tray/wooden-tray.glb'

// Measured from the approved source. The broad leather floor is nearly level;
// flatten its small scan relief to the existing dice contact plane.
const SOURCE = { halfW: .50000006, halfD: .3488412, innerW: .435, innerD: .28, floor: .08434, top: .17741484 }

function fitAxis(value: number, inner: number, outer: number, targetInner: number, targetOuter: number) {
  const inside = Math.abs(value) <= inner
  const scale = inside ? targetInner / inner : (targetOuter - targetInner) / (outer - inner)
  const fitted = inside ? value * scale : Math.sign(value) * (targetInner + (Math.abs(value) - inner) * scale)
  return { value: fitted, scale }
}

/** Fit the artwork to the existing collision contract; never mutate the cached GLB. */
export function fitWoodenGeometry(source: THREE.BufferGeometry, params: FloatingTrayParams) {
  const geometry = source.clone()
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal')
  const direction = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const x = fitAxis(position.getX(i), SOURCE.innerW, SOURCE.halfW, params.width / 2 - params.wallThickness, params.width / 2)
    const z = fitAxis(position.getZ(i), SOURCE.innerD, SOURCE.halfD, params.depth / 2 - params.wallThickness, params.depth / 2)
    const floor = Math.abs(y - SOURCE.floor) < .004 && normal && normal.getY(i) > .85
    const sy = y <= SOURCE.floor ? params.floorThickness / SOURCE.floor : params.wallHeight / (SOURCE.top - SOURCE.floor)
    position.setXYZ(i, x.value, floor ? params.floorThickness : params.floorThickness + (y - SOURCE.floor) * sy, z.value)
    if (normal) {
      if (floor) normal.setXYZ(i, 0, 1, 0)
      else {
        direction.set(normal.getX(i) / x.scale, normal.getY(i) / sy, normal.getZ(i) / z.scale).normalize()
        normal.setXYZ(i, direction.x, direction.y, direction.z)
      }
    }
  }
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
