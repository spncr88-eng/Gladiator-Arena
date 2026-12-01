import * as THREE from 'three'

/**
 * Flat-top hex prism with a light bevel so edges catch light
 * and gaps read as refined V-grooves (tabletop stone tiles).
 *
 * Geometry is centered on Y (mid-height at 0). Extruded in local
 * space then rotated to Y-up; planar XZ UVs for stone maps.
 */
export function createBeveledHexGeometry(
  radius: number,
  depth = 0.07,
  bevelSize = 0.028,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  for (let i = 0; i < 6; i++) {
    // Flat-top: vertices at 30°, 90°, … (matches hexToWorld flat-top layout)
    const angle = (Math.PI / 3) * i + Math.PI / 6
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize * 0.9,
    bevelOffset: 0,
    bevelSegments: 2,
    curveSegments: 1,
  })

  geo.rotateX(-Math.PI / 2)
  geo.computeBoundingBox()
  const bb = geo.boundingBox!
  geo.translate(0, -(bb.min.y + bb.max.y) * 0.5, 0)

  // Planar UVs from XZ so albedo/normal sit cleanly on the tile face
  const pos = geo.attributes.position
  const uvs = geo.attributes.uv
  const span = radius * 2.05
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    uvs.setXY(i, x / span + 0.5, z / span + 0.5)
  }
  uvs.needsUpdate = true
  geo.computeVertexNormals()

  return geo
}
