import * as THREE from 'three'

/**
 * Beveled regular octahedron: 8 inset triangular faces (symbol materials)
 * + edge/bevel bands (shared edge material index 8).
 */
export function createBeveledOctahedron(
  radius = 0.45,
  bevel = 0.055,
): {
  geometry: THREE.BufferGeometry
  /** Outward normals of the 8 primary faces (for "face up" detection). */
  faceNormals: THREE.Vector3[]
} {
  const px = new THREE.Vector3(radius, 0, 0)
  const nx = new THREE.Vector3(-radius, 0, 0)
  const py = new THREE.Vector3(0, radius, 0)
  const ny = new THREE.Vector3(0, -radius, 0)
  const pz = new THREE.Vector3(0, 0, radius)
  const nz = new THREE.Vector3(0, 0, -radius)

  const faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [
    [py, pz, px],
    [py, px, nz],
    [py, nz, nx],
    [py, nx, pz],
    [ny, px, pz],
    [ny, nz, px],
    [ny, nx, nz],
    [ny, pz, nx],
  ]

  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const faceNormals: THREE.Vector3[] = []
  const groups: { start: number; count: number; materialIndex: number }[] = []

  let vertexCount = 0

  const pushTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    n: THREE.Vector3,
    materialIndex: number,
    withUv: boolean,
  ) => {
    const start = vertexCount
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z)
      normals.push(n.x, n.y, n.z)
      vertexCount++
    }
    if (withUv) {
      // Equilateral triangle centered on the texture so glyphs drawn at
      // (0.5, 0.5) sit in the inradius and don't clip at face edges.
      // Circumradius ~0.46 → inradius ~0.23 of the texture.
      const cx = 0.5
      const cy = 0.5
      const R = 0.46
      const topU = cx
      const topV = cy + R
      const blU = cx - R * 0.8660254
      const blV = cy - R * 0.5
      const brU = cx + R * 0.8660254
      const brV = cy - R * 0.5
      uvs.push(topU, topV, blU, blV, brU, brV)
    } else {
      uvs.push(0, 0, 1, 0, 0.5, 1)
    }
    groups.push({ start, count: 3, materialIndex })
  }

  faces.forEach((tri, faceIndex) => {
    const [a, b, c] = tri
    const n = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3().subVectors(c, a))
      .normalize()
    const mid = new THREE.Vector3().addVectors(a, b).add(c).multiplyScalar(1 / 3)
    if (n.dot(mid) < 0) n.negate()
    faceNormals[faceIndex] = n.clone()

    // Inset triangle toward face center for bevel
    const ia = a.clone().lerp(mid, bevel / radius)
    const ib = b.clone().lerp(mid, bevel / radius)
    const ic = c.clone().lerp(mid, bevel / radius)

    // Primary symbol face
    pushTri(ia, ib, ic, n, faceIndex, true)

    // Bevel rings: original edge → inset edge (two tris each)
    const ring: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [
      [a, b, ib, ia],
      [b, c, ic, ib],
      [c, a, ia, ic],
    ]
    for (const [p0, p1, p2, p3] of ring) {
      const bn = new THREE.Vector3()
        .subVectors(p1, p0)
        .cross(new THREE.Vector3().subVectors(p2, p0))
        .normalize()
      pushTri(p0, p1, p2, bn, 8, false)
      pushTri(p0, p2, p3, bn, 8, false)
    }
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.clearGroups()
  for (const g of groups) {
    geometry.addGroup(g.start, g.count, g.materialIndex)
  }

  return { geometry, faceNormals }
}

/** Quaternion that rotates `from` direction to `to` direction. */
export function rotationFromTo(
  from: THREE.Vector3,
  to: THREE.Vector3,
): THREE.Quaternion {
  const q = new THREE.Quaternion()
  q.setFromUnitVectors(from.clone().normalize(), to.clone().normalize())
  return q
}
