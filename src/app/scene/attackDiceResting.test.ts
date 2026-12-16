import { expect, it } from 'vitest'
import { Group, Matrix3, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { approvedDice } from '../dice/approved/approvedDice'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'
import seats from './blackPlayerBoard/dice-seats.json'
import { AttackDiceLoading } from './attackDiceLoading'

const interior = floatingTrayInterior({ ...DEFAULT_FLOATING_TRAY, width: 3.52, depth: 2.56, wallThickness: .176 })

it.each(['black', 'red', 'white'] as const)('%s dice finish flat on a face and return to their exact socket pose', color => {
  const shape = {
    geometry: new ConvexGeometry(approvedDice[color].supportPoints.map(p => new Vector3(...p as [number, number, number]))),
    faceNormals: approvedDice[color].normals.map(p => new Vector3(...p as [number, number, number])),
  }
  const material = new MeshBasicMaterial()
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) for (let index = 0; index < 7; index++) {
    const scene = new Group(), board = new Group(), body = new Group(), source = new Group()
    board.position.set(-10, -.3, 0); board.rotation.y = yaw; board.scale.setScalar(.42)
    body.position.set(-10, -.27, 5); body.rotation.y = yaw - Math.PI / 2
    scene.add(board, body); board.add(source); source.position.set(2 + index * .8, .8, -1)
    source.userData.attackTrayDie = { team: 'A', color, track: color === 'red' ? 'power' : 'attack' }
    const mesh = new Mesh(shape.geometry, material)
    mesh.userData.rollNormals = shape.faceNormals
    const fit = seats[color], seat = fit.seats[index % fit.seats.length]
    mesh.scale.setScalar(fit.scale / approvedDice[color].scale)
    mesh.position.fromArray(seat.offset)
    mesh.quaternion.fromArray(seat.quaternion)
    source.add(mesh); scene.updateMatrixWorld(true)
    const original = source.matrixWorld.clone(), socketPose = mesh.quaternion.clone()
    const trip = new AttackDiceLoading([source], body, interior, 0)
    trip.advance(0); body.updateWorldMatrix(true, true)
    const carrier = trip.group.children[0]
    carrier.children[0].matrixWorld.elements.forEach((v, i) => expect(v).toBeCloseTo(original.elements[i]))
    let previous = carrier.quaternion.clone(), airborneTurn = 0
    for (let ms = 50; ms < 1250; ms += 50) {
      trip.advance(ms / 1000)
      airborneTurn += previous.angleTo(carrier.quaternion)
      previous.copy(carrier.quaternion)
    }
    expect(airborneTurn).toBeLessThanOrEqual(Math.PI + 1e-6)
    trip.advance(1.249)
    previous.copy(carrier.quaternion)
    trip.advance(1.25)
    expect(previous.angleTo(carrier.quaternion)).toBeLessThan(.001)
    previous.copy(carrier.quaternion)
    let tumble = 0
    for (let ms = 1270; ms <= 1730; ms += 20) {
      trip.advance(ms / 1000)
      tumble += previous.angleTo(carrier.quaternion)
      previous.copy(carrier.quaternion)
    }
    expect(tumble).toBeCloseTo(.5, 5)
    expect(trip.advance(2)).toBe(true)
    expect(previous.angleTo(carrier.quaternion)).toBeLessThan(.001)
    body.updateWorldMatrix(true, true)
    const borrowed = carrier.getObjectByProperty('type', 'Mesh') as Mesh
    const normalMatrix = new Matrix3().getNormalMatrix(borrowed.matrixWorld)
    const lowestFace = Math.min(...shape.faceNormals.map(n => n.clone().applyMatrix3(normalMatrix).normalize().y))
    expect(lowestFace).toBeCloseTo(-1, 6)
    const positions = shape.geometry.getAttribute('position'), point = new Vector3()
    let bottom = Infinity
    for (let i = 0; i < positions.count; i++) bottom = Math.min(bottom, point.fromBufferAttribute(positions, i).applyMatrix4(borrowed.matrixWorld).y)
    expect(bottom).toBeCloseTo(body.position.y + interior.floorY + .008, 6)
    expect(mesh.quaternion.equals(socketPose)).toBe(true)
    trip.beginReturn(3)
    expect(trip.advanceReturn(4.1)).toBe(true)
    body.updateWorldMatrix(true, true)
    carrier.children[0].matrixWorld.elements.forEach((v, i) => expect(v).toBeCloseTo(original.elements[i]))
    expect(mesh.quaternion.equals(socketPose)).toBe(true)
    trip.dispose()
  }
  shape.geometry.dispose(); material.dispose()
})
