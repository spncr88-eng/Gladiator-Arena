import * as THREE from 'three'
import type { FloatingTrayParams } from './floatingTrayTypes'
import { floatingTrayInterior } from './floatingTrayTypes'

/** Chamfered rectangle (elongated octagon) in the XZ plane, Y up later via rotate. */
export function chamferedRectShape(
  halfW: number,
  halfD: number,
  chamfer: number,
): THREE.Shape {
  const c = Math.min(chamfer, halfW * 0.49, halfD * 0.49)
  const s = new THREE.Shape()
  s.moveTo(-halfW + c, -halfD)
  s.lineTo(halfW - c, -halfD)
  s.lineTo(halfW, -halfD + c)
  s.lineTo(halfW, halfD - c)
  s.lineTo(halfW - c, halfD)
  s.lineTo(-halfW + c, halfD)
  s.lineTo(-halfW, halfD - c)
  s.lineTo(-halfW, -halfD + c)
  s.lineTo(-halfW + c, -halfD)
  return s
}

/** Closed perimeter of a chamfered rect as 3D points (Y = height). */
export function chamferedRectPerimeter(
  halfW: number,
  halfD: number,
  chamfer: number,
  y: number,
): THREE.Vector3[] {
  const c = Math.min(chamfer, halfW * 0.49, halfD * 0.49)
  const pts = [
    new THREE.Vector3(-halfW + c, y, -halfD),
    new THREE.Vector3(halfW - c, y, -halfD),
    new THREE.Vector3(halfW, y, -halfD + c),
    new THREE.Vector3(halfW, y, halfD - c),
    new THREE.Vector3(halfW - c, y, halfD),
    new THREE.Vector3(-halfW + c, y, halfD),
    new THREE.Vector3(-halfW, y, halfD - c),
    new THREE.Vector3(-halfW, y, -halfD + c),
  ]
  pts.push(pts[0]!.clone())
  return pts
}

function extrudeChamfered(
  halfW: number,
  halfD: number,
  chamfer: number,
  depth: number,
  bevel: number,
  hole?: { halfW: number; halfD: number; chamfer: number },
): THREE.ExtrudeGeometry {
  const shape = chamferedRectShape(halfW, halfD, chamfer)
  if (hole) {
    shape.holes.push(chamferedRectShape(hole.halfW, hole.halfD, hole.chamfer))
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0.001,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: 0,
    bevelSegments: 2,
    curveSegments: 1,
  })
  // Extrude is +Z — map to +Y so the tray sits on XZ.
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}

export type FloatingTrayGeometryBundle = {
  walls: THREE.ExtrudeGeometry
  floor: THREE.ExtrudeGeometry
  upperRim: THREE.TubeGeometry
  lowerRim: THREE.TubeGeometry
  dispose: () => void
}

function rimTube(
  halfW: number,
  halfD: number,
  chamfer: number,
  y: number,
  radius: number,
): THREE.TubeGeometry {
  const pts = chamferedRectPerimeter(halfW, halfD, chamfer, y)
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05)
  // Dense enough for clean neon strip without looking segmented.
  return new THREE.TubeGeometry(curve, 96, radius, 8, true)
}

export function createFloatingTrayGeometry(
  params: FloatingTrayParams,
): FloatingTrayGeometryBundle {
  const interior = floatingTrayInterior(params)
  const outerChamfer = Math.min(
    params.cornerChamfer,
    interior.outerHalfW * 0.49,
    interior.outerHalfD * 0.49,
  )

  const walls = extrudeChamfered(
    interior.outerHalfW,
    interior.outerHalfD,
    outerChamfer,
    params.wallHeight,
    params.bevelSize,
    {
      halfW: interior.halfW,
      halfD: interior.halfD,
      chamfer: interior.cornerChamfer,
    },
  )
  // Walls sit on top of the floor slab.
  walls.translate(0, params.floorThickness, 0)

  const floor = extrudeChamfered(
    interior.outerHalfW,
    interior.outerHalfD,
    outerChamfer,
    params.floorThickness,
    Math.min(params.bevelSize * 0.35, params.floorThickness * 0.35),
  )

  // Rim sits near the outer top lip (slightly inset so it reads as an edge light).
  const rimHalfW = interior.outerHalfW - params.rimSize * 0.6
  const rimHalfD = interior.outerHalfD - params.rimSize * 0.6
  const rimChamfer = Math.max(0.05, outerChamfer - params.rimSize * 0.6)
  const upperY =
    params.floorThickness + params.wallHeight + params.bevelSize * 0.35
  const lowerY = params.rimSize * 0.4

  const upperRim = rimTube(
    rimHalfW,
    rimHalfD,
    rimChamfer,
    upperY,
    params.rimSize,
  )
  const lowerRim = rimTube(
    rimHalfW,
    rimHalfD,
    rimChamfer,
    lowerY,
    params.rimSize * 0.9,
  )

  return {
    walls,
    floor,
    upperRim,
    lowerRim,
    dispose: () => {
      walls.dispose()
      floor.dispose()
      upperRim.dispose()
      lowerRim.dispose()
    },
  }
}
