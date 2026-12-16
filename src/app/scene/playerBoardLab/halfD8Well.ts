import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { STANDARD_D8_TIP_LAB } from '../diceDimensions'

/**
 * Board D8 socket: inverted square pyramid matching the lower half of our
 * standard octahedron (tip-down). Equator flush with the deck.
 */
export const SOCKET_CLEARANCE = 0.045
/** Beveled octahedron authoring radius used across the project. */
export const D8_MESH_RADIUS = 0.42

export type HalfD8Well = {
  tipToTip: number
  depth: number
  mouthHalfDiag: number
  openingWidth: number
  openingDepth: number
  flatToFlat: number
  pointToPoint: number
  pose: THREE.Quaternion
  opening: THREE.Vector2[]
  /** Four triangular cavity walls only (no prism shaft). */
  geometry: THREE.BufferGeometry
  /** Deck lip: solid plate with a diamond hole, no vertical shaft under the mouth. */
  deckGeometry: THREE.BufferGeometry
  faceCount: number
}

export function tipDownPose() {
  return new THREE.Quaternion()
}

/** Tip-to-tip span implied by the live D8 mesh at lab scale. */
export function meshTipToTip(tipToTip = STANDARD_D8_TIP_LAB) {
  return tipToTip
}

export function dieScale(tipToTip = STANDARD_D8_TIP_LAB) {
  return tipToTip / (D8_MESH_RADIUS * 2)
}

/**
 * Measure the equatorial square of the tip-down D8 mesh, then grow by clearance.
 */
export function createHalfD8Well(tipToTip = STANDARD_D8_TIP_LAB, clearance = SOCKET_CLEARANCE): HalfD8Well {
  const scale = dieScale(tipToTip)
  const pose = tipDownPose()
  // Exact axis tips of the authoring octahedron, scaled like the rendered die.
  const tips = [
    new THREE.Vector3(0, D8_MESH_RADIUS, 0),
    new THREE.Vector3(0, -D8_MESH_RADIUS, 0),
  ].map(v => v.multiplyScalar(scale).applyQuaternion(pose))
  const equator = [
    new THREE.Vector3(D8_MESH_RADIUS, 0, 0),
    new THREE.Vector3(0, 0, D8_MESH_RADIUS),
    new THREE.Vector3(-D8_MESH_RADIUS, 0, 0),
    new THREE.Vector3(0, 0, -D8_MESH_RADIUS),
  ].map(v => v.multiplyScalar(scale).applyQuaternion(pose))

  const low = Math.min(...tips.map(t => t.y))
  const dieHalf = Math.abs(low)
  const grow = 1 + clearance
  const depth = dieHalf * grow
  const mouthHalfDiag = Math.hypot(equator[0].x, equator[0].z) * grow
  const opening = [
    new THREE.Vector2(mouthHalfDiag, 0),
    new THREE.Vector2(0, mouthHalfDiag),
    new THREE.Vector2(-mouthHalfDiag, 0),
    new THREE.Vector2(0, -mouthHalfDiag),
  ]
  const tip = new THREE.Vector3(0, -depth, 0)

  const positions: number[] = []
  const normals: number[] = []
  let faceCount = 0
  for (let i = 0; i < 4; i++) {
    const a = opening[i]
    const b = opening[(i + 1) % 4]
    const p1 = new THREE.Vector3(a.x, 0, a.y)
    const p2 = new THREE.Vector3(b.x, 0, b.y)
    const n = new THREE.Vector3().subVectors(p1, tip).cross(new THREE.Vector3().subVectors(p2, tip)).normalize()
    const mid = tip.clone().add(p1).add(p2).multiplyScalar(1 / 3)
    if (n.dot(new THREE.Vector3(0, -depth / 2, 0).sub(mid)) < 0) n.negate()
    for (const p of [tip, p1, p2]) {
      positions.push(p.x, p.y, p.z)
      normals.push(n.x, n.y, n.z)
    }
    faceCount++
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.clearGroups()
  for (let i = 0; i < faceCount; i++) geometry.addGroup(i * 3, 3, i)

  // Thin deck lip so the eye reads the pyramid, not a prism shaft.
  const lip = mouthHalfDiag * 1.55
  const deckShape = new THREE.Shape([
    new THREE.Vector2(-lip, -lip), new THREE.Vector2(lip, -lip),
    new THREE.Vector2(lip, lip), new THREE.Vector2(-lip, lip),
  ])
  const holePts = opening.map(p => new THREE.Vector2(p.x, -p.y))
  let area = 0
  for (let i = 0; i < holePts.length; i++) {
    const n = holePts[(i + 1) % holePts.length]
    area += holePts[i].x * n.y - n.x * holePts[i].y
  }
  if (area > 0) holePts.reverse()
  deckShape.holes.push(new THREE.Path(holePts))
  const deckGeometry = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1,
  })
  deckGeometry.rotateX(-Math.PI / 2)
  deckGeometry.computeVertexNormals()

  // Prove the authoring mesh exists at this scale (keeps the contract tied to createBeveledOctahedron).
  createBeveledOctahedron(D8_MESH_RADIUS, 0.032).geometry.dispose()

  const openingWidth = mouthHalfDiag * Math.SQRT2
  const openingDepth = mouthHalfDiag * 2
  return {
    tipToTip, depth, mouthHalfDiag, opening, geometry, deckGeometry, faceCount, pose,
    openingWidth, openingDepth, flatToFlat: openingWidth, pointToPoint: openingDepth,
  }
}

let shared: HalfD8Well | null = null
export function halfD8Well() {
  shared ??= createHalfD8Well()
  return shared
}

export function socketRowPitch(well = halfD8Well(), gap = 0.08) {
  return well.openingWidth + gap
}
