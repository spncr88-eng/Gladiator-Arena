import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { STANDARD_D8_FACE_MM, STANDARD_D8_TIP_LAB, STANDARD_D8_TIP_WORLD, tipToFaceMm } from '../diceDimensions'
import { createHalfD8Well, dieScale, D8_MESH_RADIUS, SOCKET_CLEARANCE, socketRowPitch } from './halfD8Well'

describe('square-pyramid D8 socket', () => {
  const well = createHalfD8Well()
  const r = STANDARD_D8_TIP_LAB / 2

  it('matches the 16 mm face-to-face standard D8 mesh scale', () => {
    expect(tipToFaceMm(STANDARD_D8_TIP_WORLD)).toBeCloseTo(STANDARD_D8_FACE_MM, 4)
    expect(well.tipToTip).toBeCloseTo(STANDARD_D8_TIP_LAB, 8)
    expect(dieScale()).toBeCloseTo(STANDARD_D8_TIP_LAB / (D8_MESH_RADIUS * 2), 8)
  })

  it('has four triangular faces that meet at a single tip', () => {
    expect(well.faceCount).toBe(4)
    expect(well.opening).toHaveLength(4)
    expect(well.depth).toBeCloseTo(r * (1 + SOCKET_CLEARANCE), 5)
    const positions = well.geometry.getAttribute('position')
    expect(positions.count).toBe(12)
    for (let i = 0; i < 4; i++) {
      const tip = new THREE.Vector3().fromBufferAttribute(positions, i * 3)
      expect(tip.x).toBeCloseTo(0, 5)
      expect(tip.z).toBeCloseTo(0, 5)
      expect(tip.y).toBeCloseTo(-well.depth, 5)
    }
  })

  it('presents a sloping interior to a ray looking into the empty cavity', () => {
    const mesh = new THREE.Mesh(well.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
    mesh.updateMatrixWorld()
    const ray = new THREE.Raycaster(new THREE.Vector3(0.05, 0.4, 0.05), new THREE.Vector3(0, -1, 0).normalize())
    const hits = ray.intersectObject(mesh)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0].face).toBeTruthy()
    expect(Math.abs(hits[0].face!.normal.y)).toBeLessThan(0.95)
    expect(hits[0].point.y).toBeGreaterThan(-well.depth - 1e-3)
    expect(hits[0].point.y).toBeLessThan(-0.01)
  })

  it('orients cavity normals into the empty volume (toward the axis)', () => {
    const normals = well.geometry.getAttribute('normal')
    const positions = well.geometry.getAttribute('position')
    for (let i = 0; i < 4; i++) {
      const n = new THREE.Vector3().fromBufferAttribute(normals, i * 3)
      const mid = new THREE.Vector3()
        .fromBufferAttribute(positions, i * 3)
        .add(new THREE.Vector3().fromBufferAttribute(positions, i * 3 + 1))
        .add(new THREE.Vector3().fromBufferAttribute(positions, i * 3 + 2))
        .multiplyScalar(1 / 3)
      const towardAxis = new THREE.Vector3(0, mid.y, 0).sub(mid)
      expect(n.dot(towardAxis)).toBeGreaterThan(0)
      expect(n.y).toBeGreaterThan(0.2)
    }
  })

  it('keeps the deck as a thin lip with a diamond hole (no covering plate)', () => {
    expect(well.deckGeometry).toBeTruthy()
    const box = new THREE.Box3().setFromBufferAttribute(
      well.deckGeometry.getAttribute('position') as THREE.BufferAttribute,
    )
    expect(box.max.y - box.min.y).toBeLessThan(0.08)
    const mesh = new THREE.Mesh(well.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
    const down = new THREE.Raycaster(new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0, -1, 0))
    const hits = down.intersectObject(mesh)
    expect(hits[0]?.point.y).toBeCloseTo(-well.depth, 3)
  })

  it('exposes four material groups for diagnostic face coloring', () => {
    expect(well.geometry.groups).toHaveLength(4)
    for (let i = 0; i < 4; i++) {
      expect(well.geometry.groups[i]).toMatchObject({ start: i * 3, count: 3, materialIndex: i })
    }
  })

  it('seats the real octahedron tip-down with the equator at the deck', () => {
    const die = createBeveledOctahedron(D8_MESH_RADIUS, 0.032)
    const scale = dieScale()
    const tips = [
      new THREE.Vector3(0, D8_MESH_RADIUS, 0),
      new THREE.Vector3(0, -D8_MESH_RADIUS, 0),
    ].map(v => v.multiplyScalar(scale).applyQuaternion(well.pose))
    expect(Math.min(...tips.map(t => t.y))).toBeCloseTo(-r, 4)
    expect(Math.max(...tips.map(t => t.y))).toBeCloseTo(r, 4)
    expect(well.depth).toBeGreaterThan(r)
    expect(die.faceNormals).toHaveLength(8)
  })

  it('packs eight sockets in a category row without overlap', () => {
    const pitch = socketRowPitch(well)
    expect(pitch).toBeGreaterThan(well.openingWidth)
    expect(pitch * 7 + well.openingWidth).toBeLessThan(8 * well.openingDepth)
  })
})
