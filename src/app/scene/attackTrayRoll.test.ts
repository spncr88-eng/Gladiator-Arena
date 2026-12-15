import { describe, expect, it, vi } from 'vitest'
import { Group, Matrix3, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { createBeveledOctahedron } from '../dice/geometry/beveledOctahedron'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'
import { AttackDiceLoading } from './attackDiceLoading'

const interior = floatingTrayInterior({ ...DEFAULT_FLOATING_TRAY, width: 3.52, depth: 2.56, wallThickness: .176 })
function setup() {
  const body = new Group(), board = new Group()
  board.position.set(-5, 0, 2); board.rotation.y = .8; board.scale.setScalar(.42)
  const shape = createBeveledOctahedron(.42, .032)
  const sources = ['black', 'white', 'red', 'black'].map((color, i) => {
    const source = new Group()
    source.userData.attackTrayDie = { team: 'A', color, track: color === 'red' ? 'power' : 'attack' }
    const mesh = new Mesh(shape.geometry, new MeshBasicMaterial())
    mesh.userData.rollNormals = shape.faceNormals
    mesh.userData.rollSymbols = ['Blank', 'Blank', 'Hit', 'Hit', 'Hit', 'Hit', 'Double hit', 'Crit']
    mesh.quaternion.setFromUnitVectors(shape.faceNormals[i], new Vector3(0, 1, 0))
    source.position.set(i * .8, .7, 0); source.add(mesh); board.add(source)
    return source
  })
  board.updateMatrixWorld(true)
  const original = sources.map(source => source.matrixWorld.clone())
  const sound = vi.fn()
  const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
  return { body, shape, sources, original, trip, sound }
}

describe('attack tray Roll', () => {
  it('lands the authoritative combat symbols face up even when result order differs from tray order', () => {
    const { trip, body, shape } = setup()
    trip.advance(3)
    const results = [
      { color: 'black' as const, symbol: 'critical' as const },
      { color: 'black' as const, symbol: 'blank' as const },
      { color: 'white' as const, symbol: 'hit' as const },
      { color: 'red' as const, symbol: 'doubleHit' as const },
    ].map(result => ({ ...result, damage: 0, protection: 0, grantsPrecision: false, isCritical: false, faceIndex: 0 }))
    expect(trip.roll(4, () => .3, results.slice(0, 2))).toBe(false)
    expect(trip.roll(4, () => .3, results)).toBe(true)
    trip.advance(6); body.updateMatrixWorld(true)
    const indices = [7, 2, 6, 0]
    trip.group.children.forEach((carrier, i) => {
      const mesh = carrier.getObjectByProperty('type', 'Mesh') as Mesh
      const normal = shape.faceNormals[indices[i]].clone().applyMatrix3(new Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize()
      expect(normal.y).toBeCloseTo(1, 6)
    })
    trip.dispose()
  })
  it('uses the loaded pool, rejects premature/duplicate rolls, and tumbles every die', () => {
    const { trip, sources, sound } = setup()
    expect(trip.colors).toEqual(['black', 'white', 'red', 'black'])
    expect(trip.roll(.5)).toBe(false)
    trip.advance(3)
    const before = trip.group.children.map(die => die.quaternion.clone())
    expect(trip.roll(4, () => .4)).toBe(true)
    expect(trip.roll(4)).toBe(false)
    expect(trip.advance(4.3)).toBe(false)
    trip.group.children.forEach((die, i) => expect(die.quaternion.angleTo(before[i])).toBeGreaterThan(.1))
    expect(sources.every(source => !source.visible)).toBe(true)
    expect(trip.advance(6)).toBe(true)
    expect(trip.rolling).toBe(false)
    expect(trip.roll(7)).toBe(false)
    expect(sound.mock.calls.slice(-2)).toEqual([['roll'], ['stop']])
    trip.dispose()
  })

  it('keeps hulls within the tray, lands the selected face up, and returns to the exact sockets', () => {
    const { body, shape, trip, sources, original } = setup()
    trip.advance(3)
    trip.roll(4, () => .4)
    const point = new Vector3()
    for (let frame = 0; frame <= 100; frame++) {
      trip.advance(4 + frame / 60)
      body.updateMatrixWorld(true)
      for (const carrier of trip.group.children) {
        const mesh = carrier.getObjectByProperty('type', 'Mesh') as Mesh
        const positions = mesh.geometry.getAttribute('position')
        for (let vertex = 0; vertex < positions.count; vertex++) {
          point.fromBufferAttribute(positions, vertex).applyMatrix4(mesh.matrixWorld)
          expect(point.y).toBeGreaterThanOrEqual(interior.floorY)
          expect(Math.abs(point.x)).toBeLessThan(interior.halfW)
          expect(Math.abs(point.z)).toBeLessThan(interior.halfD)
        }
      }
    }
    for (const carrier of trip.group.children) {
      const mesh = carrier.getObjectByProperty('type', 'Mesh') as Mesh
      const normal = shape.faceNormals[3].clone().applyMatrix3(new Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize()
      expect(normal.y).toBeCloseTo(1, 6)
    }
    trip.beginReturn(7)
    expect(trip.advanceReturn(9)).toBe(true)
    body.updateMatrixWorld(true)
    trip.group.children.forEach((carrier, i) => {
      carrier.children[0].matrixWorld.elements.forEach((v, j) => expect(v).toBeCloseTo(original[i].elements[j]))
    })
    expect(sources.every(source => source.visible)).toBe(true)
    trip.dispose()
  })

  it('stops roll audio and restores the originals if the attack is interrupted', () => {
    const { trip, sources, sound } = setup()
    trip.advance(3); trip.roll(4); trip.advance(4.2); trip.dispose()
    expect(sound.mock.calls.at(-1)).toEqual(['stop'])
    expect(sources.every(source => source.visible)).toBe(true)
  })
})

it('targets one physical die for a forced reroll without disturbing other dice or their size', () => {
  const { trip, body, shape } = setup()
  trip.advance(3); trip.roll(4, () => .4); trip.advance(6)
  const before = trip.copies.map(copy => ({ position: copy.position.clone(), quaternion: copy.quaternion.clone(), scale: copy.scale.clone() }))
  const result = { color: 'black' as const, symbol: 'critical' as const, damage: 1, protection: 0, grantsPrecision: false, isCritical: true, faceIndex: 7 }
  expect(trip.rollSelected(7, [0], () => .5, [result])).toBe(true)
  expect(trip.rollSelected(7, [0], () => .5, [result])).toBe(false)
  trip.advance(9); body.updateMatrixWorld(true)
  trip.copies.slice(1).forEach((copy, i) => {
    expect(copy.position.equals(before[i+1].position)).toBe(true)
    expect(copy.quaternion.equals(before[i+1].quaternion)).toBe(true)
    expect(copy.scale.equals(before[i+1].scale)).toBe(true)
  })
  const mesh = trip.copies[0].getObjectByProperty('type','Mesh') as Mesh
  expect(shape.faceNormals[7].clone().applyMatrix3(new Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize().y).toBeCloseTo(1,6)
  trip.dispose()
})

it.each([['bronze','bronze','shield',2],['iron','silver','shield',2],['steel','gold','doubleShield',7]] as const)('lands %s armor on its authoritative protection symbol', (physical, color, symbol, face) => {
  const body = new Group(), source = new Group(), shape = createBeveledOctahedron(.42,.032)
  source.userData.attackTrayDie = { team:'A', color:physical, track:'defense' }
  const mesh = new Mesh(shape.geometry,new MeshBasicMaterial())
  mesh.userData.rollNormals = shape.faceNormals
  mesh.userData.rollSymbols = ['Blank','Blank','Block','Block','Block','Block','Block','Double block']
  source.add(mesh)
  const trip = new AttackDiceLoading([source],body,interior,0)
  trip.advance(3)
  expect(trip.roll(4, () => .3, [{ color,symbol,damage:0,protection:2,grantsPrecision:false,isCritical:false,faceIndex:face }])).toBe(true)
  trip.advance(6);body.updateMatrixWorld(true)
  const copy = trip.copies[0].getObjectByProperty('type','Mesh') as Mesh
  expect(shape.faceNormals[face].clone().applyMatrix3(new Matrix3().getNormalMatrix(copy.matrixWorld)).normalize().y).toBeCloseTo(1,6)
  trip.dispose()
})
