import { expect, it } from 'vitest'
import * as THREE from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { approvedDice, type ApprovedDieId } from '../dice/approved/approvedDice'
import seats from './blackPlayerBoard/dice-seats.json'
import { dieBottomWorld, groundedPieceY, rememberDieSeats, restoreDieSeats } from './diePlacement'
import { startDieToss, advanceDieToss } from './tabletopSelection'

it.each(Object.keys(approvedDice) as ApprovedDieId[])('%s rests above the surface after a socket drop, every roll face, and a second drop', id => {
  const spec = approvedDice[id], fit = seats[id], seat = fit.seats[0]
  const board = new THREE.Group(), root = new THREE.Group(), face = new THREE.Group()
  board.position.set(3, .3, -2); board.scale.setScalar(.42); board.rotation.y = Math.PI / 2
  board.add(root); root.add(face); root.position.set(1, .47, 2)
  const geometry = new ConvexGeometry(spec.supportPoints.map(p => new THREE.Vector3(...p)))
  const mesh = new THREE.Mesh(geometry); face.add(mesh)
  mesh.scale.setScalar(fit.scale / spec.scale); mesh.position.fromArray(seat.offset); mesh.quaternion.fromArray(seat.quaternion)
  mesh.userData.rollNormals = spec.normals.map(p => new THREE.Vector3(...p))
  rememberDieSeats(root)
  const original = { p: mesh.position.clone(), q: mesh.quaternion.clone() }
  const drop = (surface: number) => {
    const world = root.getWorldPosition(new THREE.Vector3()); world.y = groundedPieceY(root, surface)
    root.position.copy(board.worldToLocal(world)); root.updateMatrixWorld(true)
    expect(dieBottomWorld(root)).toBeCloseTo(surface + .008, 6)
  }
  drop(-.02)
  for (let i = 0; i < 8; i++) {
    const toss = startDieToss(mesh, () => (i + .1) / 8, root, () => .25)!
    advanceDieToss(toss, toss.duration)
    expect(dieBottomWorld(root)).toBeCloseTo(.258, 6)
    expect(mesh.userData.rollNormals[i].clone().applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion())).y).toBeCloseTo(1)
    drop(.6)
  }
  restoreDieSeats(root)
  expect(mesh.position.toArray()).toEqual(original.p.toArray())
  expect(mesh.quaternion.toArray()).toEqual(original.q.toArray())
  geometry.dispose()
})

it('rolling straight from a recessed socket lands above the actual surface', () => {
  const parent = new THREE.Group(), root = new THREE.Group(), mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.4))
  parent.scale.setScalar(.42); parent.add(root); root.add(mesh); root.position.y = .3
  mesh.userData.rollNormals = [new THREE.Vector3(1, 1, 1).normalize()]
  const toss = startDieToss(mesh, () => .2, root, () => .4)!
  advanceDieToss(toss, toss.duration)
  expect(dieBottomWorld(root)).toBeCloseTo(.408, 6)
  mesh.geometry.dispose()
})
