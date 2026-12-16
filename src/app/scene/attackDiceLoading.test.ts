import { describe, expect, it, vi } from 'vitest'
import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { AttackDiceLoading, attackDiceSources, attackDieLoadingPoint } from './attackDiceLoading'
import { DEFAULT_TRAY_SLAM, TraySlam } from './traySlam'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'

const interior = floatingTrayInterior({ ...DEFAULT_FLOATING_TRAY, width: 3.52, depth: 2.56, wallThickness: .176 })
function setup(yaw = 0, count = 4) {
  const scene = new Group(), board = new Group(), body = new Group()
  board.position.set(0, -.3, 10.8); board.rotation.y = yaw; board.scale.setScalar(.42)
  body.position.set(4.8, -.27, 10.8); body.rotation.y = yaw - Math.PI / 2
  scene.add(board, body)
  const sources = Array.from({ length: count }, (_, index) => {
    const source = new Group()
    source.userData.attackTrayDie = { team: 'D', track: index % 2 ? 'power' : 'attack', color: index % 2 ? 'red' : 'black' }
    source.position.set(index * .8, .8, -1)
    const mesh = new Mesh(new BoxGeometry(.7, .7, .7), new MeshBasicMaterial())
    mesh.position.set(.02, -.12, .03)
    source.add(mesh); board.add(source)
    return source
  })
  scene.updateMatrixWorld(true)
  return { scene, board, body, sources }
}

describe('attack dice loading', () => {
  it('borrows only the requested red dice and supplements only missing ability slots', () => {
    const { scene, board, sources, body } = setup(0, 6)
    const extras = [0, 1, 2].map(() => {
      const die = new Group()
      die.userData.attackTrayDie = { team: 'D', track: 'ability', color: 'red' }
      die.add(new Mesh(new BoxGeometry(.7, .7, .7)))
      board.add(die)
      return die
    })
    const borrow = (count: number) => attackDiceSources(scene, 'D', [{ color: 'red', count }], false, extras)
    expect(borrow(2)).toEqual([sources[1], sources[3]])
    expect(borrow(3)).toEqual([sources[1], sources[3], sources[5]])
    board.remove(sources[5])
    const mixed = borrow(3)
    expect(mixed).toEqual([sources[1], sources[3], extras[2]])
    const trip = new AttackDiceLoading(mixed, body, interior, 0)
    expect(sources[0].visible).toBe(true)
    expect(mixed.every(die => !die.visible)).toBe(true)
    trip.advance(3)
    trip.beginReturn(5)
    expect(trip.advanceReturn(7)).toBe(true)
    expect(mixed.every(die => die.visible)).toBe(true)
    trip.dispose()
  })

  it.each([0, Math.PI / 2, Math.PI, -.7])('carries speed and forward spin through impact at tray yaw %s', yaw => {
    const { body, sources } = setup(0, 1)
    const home = { x: body.position.x, z: body.position.z, yaw: body.rotation.y, bodyY: body.position.y }
    const slam = new TraySlam(DEFAULT_TRAY_SLAM, vi.fn())
    slam.advance(0)
    body.position.set(0, slam.heights[0], 0)
    body.rotation.y = yaw
    const trip = new AttackDiceLoading(sources, body, interior, 0, undefined, () => .5, slam.heights[0], home)
    slam.includeDice(0, trip.loadingMs)
    const die = trip.copies[0]
    const at = (offset: number) => {
      slam.advance(trip.loadingMs - 600 + offset)
      body.position.y = slam.heights[0]
      trip.advanceSlam(slam, 0)
      return die.position.clone().setY(0)
    }
    const before = at(-10), hit = at(0)
    const approach = hit.clone().sub(before)
    const forward = approach.clone().normalize()
    const axis = new Vector3(forward.z, 0, -forward.x)
    const impact = die.quaternion.clone()
    const after = at(10).sub(hit)
    expect(after.length() / approach.length()).toBeGreaterThan(.75)
    expect(after.length() / approach.length()).toBeLessThan(.85)
    expect(after.normalize().dot(forward)).toBeCloseTo(1, 6)
    const rotation = die.quaternion.clone().multiply(impact.invert())
    expect(new Vector3(rotation.x, rotation.y, rotation.z).dot(axis)).toBeGreaterThan(0)
    let previous = hit, speed = Infinity
    for (let ms = 30; ms <= 480; ms += 30) {
      const current = at(ms)
      const step = current.clone().sub(previous)
      expect(step.dot(forward)).toBeGreaterThan(0)
      expect(step.length()).toBeLessThan(speed)
      expect(Math.abs(current.x)).toBeLessThan(interior.halfW - .25)
      expect(Math.abs(current.z)).toBeLessThan(interior.halfD - .25)
      speed = step.length()
      previous = current
    }
    expect(previous.distanceTo(hit)).toBeGreaterThan(.6)
    expect(at(600).distanceTo(previous)).toBeCloseTo(0)
    trip.dispose()
  })

  it('keeps the original speed calibration for the longer crossing to a rotated slam tray', () => {
    const measure = (drop: boolean) => {
      const { body, sources } = setup(.45, 1)
      const home = { x: body.position.x, z: body.position.z, yaw: body.rotation.y, bodyY: body.position.y }
      const slam = new TraySlam(DEFAULT_TRAY_SLAM, vi.fn())
      slam.advance(0)
      if (drop) {
        body.position.set(0, slam.heights[0], -3)
        body.rotation.y = .7
      }
      const sound = vi.fn()
      const trip = new AttackDiceLoading(sources, body, interior, 0, sound, () => .5,
        drop ? slam.heights[0] : 0, drop ? home : undefined)
      slam.includeDice(0, trip.loadingMs)
      const at = (ms: number) => {
        if (drop) {
          slam.advance(ms)
          body.position.y = slam.heights[0]
          trip.advanceSlam(slam, 0)
        } else trip.advance(ms / 1000)
        return trip.copies[0].getWorldPosition(new Vector3()).setY(0)
      }
      const start = at(0)
      const contact = trip.loadingMs - 600
      const middle = drop ? (125 + contact) / 2 : (225 + contact - 250) / 2
      const speed = at(middle - 1).distanceTo(at(middle + 1)) / .002
      at(contact - 2)
      expect(sound).not.toHaveBeenCalled()
      at(contact)
      expect(sound.mock.calls).toEqual([['roll']])
      const distance = start.distanceTo(at(trip.loadingMs))
      trip.dispose()
      return { speed, contact, distance }
    }
    const normal = measure(false), drop = measure(true)
    expect(drop.contact).toBeGreaterThan(normal.contact)
    expect(normal.contact).toBe(1250)
    expect(drop.speed).toBeCloseTo(normal.speed, 2)
    expect(drop.speed).toBeCloseTo(1.5 * (normal.distance - .1) / (.62 * 1.25), 2)
  })

  it.each([0, 1])('flies pool %i from the board during descent and lands after its own impact', index => {
    const { body, sources } = setup(.45)
    const original = sources.map(source => source.matrixWorld.clone())
    const slam = new TraySlam(DEFAULT_TRAY_SLAM, vi.fn())
    slam.advance(0)
    body.position.set(0, slam.heights[index], 0)
    const sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound, () => .5, slam.heights[index])
    slam.includeDice(index, trip.loadingMs)
    const frame = (ms: number) => {
      slam.advance(ms)
      body.position.y = slam.heights[index]
      trip.advanceSlam(slam, index)
      body.updateWorldMatrix(true, true)
      return trip.copies.map(copy => new Box3().setFromObject(copy))
    }
    frame(0)
    trip.copies.forEach((copy, i) => copy.children[0].matrixWorld.elements.forEach((v, j) =>
      expect(v).toBeCloseTo(original[i].elements[j], 6)))
    const drop = index * DEFAULT_TRAY_SLAM.staggerMs
    const launch = drop + 125
    const impact = drop + DEFAULT_TRAY_SLAM.descentMs
    const start = frame(drop)
    frame(launch - 1)
    trip.copies.forEach((copy, i) => copy.children[0].matrixWorld.elements.forEach((v, j) =>
      expect(v).toBeCloseTo(original[i].elements[j], 6)))
    expect(frame(launch + 80)[0].min.y).toBeGreaterThan(start[0].min.y)
    expect(body.position.y).toBeGreaterThan(0)
    expect(frame(impact)[0].min.y).toBeGreaterThan(start[0].min.y)
    expect(frame(launch + 625).every(box => box.min.y > interior.floorY + 1)).toBe(true)
    const center = (ms: number) => frame(launch + ms)[0].getCenter(new Vector3())
    const descending = center(1090)
    const turn = trip.copies[0].quaternion.clone()
    const nearFloor = center(1170)
    expect(turn.angleTo(trip.copies[0].quaternion)).toBeGreaterThan(.4)
    expect(sound).not.toHaveBeenCalled()
    const first = frame(launch + 1250)
    const hit = first[0].getCenter(new Vector3())
    expect(nearFloor.y - hit.y).toBeGreaterThan(descending.y - nearFloor.y)
    expect(sound.mock.calls).toEqual([['roll']])
    const contactRotation = trip.copies[0].quaternion.clone()
    expect(first[0].min.y).toBeCloseTo(interior.floorY + .008)
    expect(first[3].min.y).toBeGreaterThan(interior.floorY + .05)
    const bounce = frame(launch + 1340)[0]
    expect(trip.copies[0].quaternion.angleTo(contactRotation)).toBeGreaterThan(.8)
    expect(bounce.min.y - first[0].min.y).toBeCloseTo(.135)
    const forward = hit.clone().sub(nearFloor).setY(0).normalize()
    expect(bounce.getCenter(new Vector3()).sub(hit).dot(forward)).toBeGreaterThan(.08)
    expect(frame(launch + 1430)[0].min.y).toBeCloseTo(first[0].min.y)
    expect(frame(launch + 1475)[0].min.y - first[0].min.y).toBeCloseTo(.03)
    expect(frame(launch + 1250 + 3 * 85)[3].min.y).toBeCloseTo(interior.floorY + .008)
    frame(drop + trip.loadingMs)
    expect(sound.mock.calls).toEqual([['roll'], ['stop']])
    expect(trip.copies[0].quaternion.angleTo(contactRotation)).toBeGreaterThan(2.2)
    body.position.y = 2.15
    body.updateWorldMatrix(true, true)
    for (const copy of trip.copies) {
      expect(new Box3().setFromObject(copy).min.y).toBeCloseTo(2.15 + interior.floorY + .008)
    }
    trip.dispose()
    expect(sources.every(source => source.visible)).toBe(true)
  })

  it('takes only the attacking player’s offensive dice, excluding markers and defense', () => {
    const { scene, board, sources } = setup()
    for (const [team, track, color] of [['A', 'attack', 'black'], ['D', 'defense', 'wood'], ['D', 'power', 'conditioning-strength']]) {
      const other = new Group(); other.userData.attackTrayDie = { team, track, color }; board.add(other)
    }
    expect(attackDiceSources(scene, 'D')).toEqual(sources)
  })

  it.each([0, Math.PI / 2, Math.PI, -Math.PI / 2])('preserves the exact starting world pose at board yaw %s and lands on the floor', yaw => {
    const { sources, body } = setup(yaw)
    const before = sources.map(source => source.matrixWorld.clone())
    const trip = new AttackDiceLoading(sources, body, interior, 10)
    trip.advance(10)
    body.updateWorldMatrix(true, true)
    trip.group.children.forEach((copy, index) => {
      copy.children[0].matrixWorld.elements.forEach((value, i) => expect(value).toBeCloseTo(before[index].elements[i]))
      expect(sources[index].visible).toBe(false)
    })
    expect(trip.advance(11.5)).toBe(false) // Dice have landed but are still rolling.
    expect(trip.advance(12.2)).toBe(true)
    for (const copy of trip.group.children) {
      const bounds = new Box3().setFromObject(copy.clone(true))
      expect(bounds.min.y).toBeCloseTo(interior.floorY + .008)
      expect(Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x))).toBeLessThan(interior.halfW)
      expect(Math.max(Math.abs(bounds.min.z), Math.abs(bounds.max.z))).toBeLessThan(interior.halfD)
    }
    const local = trip.group.children.map(copy => copy.position.clone())
    body.position.set(-3, 2.5, 1); body.rotation.y += .8; body.updateMatrixWorld(true)
    trip.group.children.forEach((copy, i) => expect(copy.position.equals(local[i])).toBe(true))
    trip.dispose()
    expect(sources.every(source => source.visible)).toBe(true)
    expect(body.children).toHaveLength(0)
  })

  it('restores picking and approved shared assets on cancellation, then loads again', () => {
    const { sources, body } = setup()
    const mesh = sources[0].children[0] as Mesh, raycast = mesh.raycast
    const trip = new AttackDiceLoading(sources, body, interior, 0)
    const borrowed = trip.group.children[0].getObjectByProperty('type', 'Mesh') as Mesh
    expect(borrowed.geometry).toBe(mesh.geometry)
    expect(borrowed.material).toBe(mesh.material)
    trip.advance(.35); trip.dispose(); trip.dispose()
    expect(mesh.raycast).toBe(raycast)
    expect(sources[0].visible).toBe(true)
    const again = new AttackDiceLoading(sources, body, interior, 2)
    expect(again.advance(2)).toBe(false)
    expect(again.advance(4.3)).toBe(true)
    again.dispose()
  })

  it('does not delay an empty board, and waits for the last die in a full inventory', () => {
    const { body, sources } = setup(0, 20)
    const empty = new AttackDiceLoading([], body, interior, 0)
    expect(empty.advance(0)).toBe(true); empty.dispose()
    const full = new AttackDiceLoading(sources, body, interior, 0)
    expect(full.advance(2.1)).toBe(false)
    expect(full.advance(2.22)).toBe(true)
    full.dispose()
  })

  it('lifts clear of the tray on return and finishes exactly on the board socket', () => {
    const from = new Vector3(-3, .3, 1), to = new Vector3(.4, .2, 0)
    const lifted = attackDieLoadingPoint(from, to, .18)
    expect(lifted.x).toBe(from.x); expect(lifted.y).toBeGreaterThan(from.y)
    expect(attackDieLoadingPoint(from, to, .5).y).toBeGreaterThan(.9)
    expect(attackDieLoadingPoint(from, to, 1).distanceTo(to)).toBeLessThan(1e-10)
  })

  it('floats into the normal tray and settles without overshooting while the tray lifts', () => {
    const { body, sources } = setup(0, 1)
    const trip = new AttackDiceLoading(sources, body, interior, 0, undefined, () => .5)
    const die = trip.group.children[0]
    const start = die.position.clone()
    trip.advance(.2)
    expect(die.position.x).toBe(start.x)
    expect(die.position.z).toBe(start.z)
    expect(die.position.y).toBeGreaterThan(start.y)
    trip.advance(.65)
    expect(Math.abs(die.quaternion.x) + Math.abs(die.quaternion.z)).toBeGreaterThan(.05)
    expect(trip.readyToDepart(1.249)).toBe(false)
    trip.advance(1.05)
    const approach = die.position.clone()
    expect(trip.advance(1.25)).toBe(false)
    // Measure the residual roll from first contact, after the random arrival yaw.
    const original = die.quaternion.clone()
    expect(trip.readyToDepart(1.25)).toBe(true)
    const landed = die.position.clone()
    expect(landed.x).toBeCloseTo(approach.x, 6)
    expect(landed.z).toBeCloseTo(approach.z, 6)
    expect(landed.y).toBeLessThan(approach.y)
    const incoming = landed.clone().sub(start).setY(0).normalize()
    expect(new Box3().setFromObject(die.clone(true)).min.y).toBeCloseTo(interior.floorY + .008)
    body.position.set(-2, 3, 1)
    body.rotation.y += .5
    for (const t of [1.26, 1.34, 1.43, 1.49, 1.52, 1.73]) {
      expect(trip.advance(t)).toBe(false)
      expect(new Box3().setFromObject(die.clone(true)).min.y).toBeCloseTo(interior.floorY + .008, 5)
      const fraction = 1 - (1 - (t - 1.25) / .48) ** 2
      expect(die.position.clone().sub(landed).dot(incoming)).toBeCloseTo(.1 * fraction, 5)
      expect(die.quaternion.angleTo(original)).toBeCloseTo(.5 * fraction, 5)
    }
    expect(trip.advance(1.86)).toBe(true)
    expect(die.position.clone().sub(landed).dot(incoming)).toBeCloseTo(.1, 5)
    expect(die.quaternion.angleTo(original)).toBeCloseTo(.5, 5)
    body.updateWorldMatrix(true, true)
    expect(die.getWorldPosition(new Vector3()).distanceTo(body.localToWorld(die.position.clone()))).toBeLessThan(1e-8)
    trip.dispose()
  })

  it('waits for the last staggered impact, then departs without cutting off the rolling sound', () => {
    const { body, sources } = setup(0, 4), sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
    trip.advance(1.25)
    expect(trip.readyToDepart(1.25)).toBe(false)
    expect(trip.readyToDepart(1.504)).toBe(false)
    expect(trip.advance(1.506)).toBe(false)
    expect(trip.readyToDepart(1.506)).toBe(true)
    expect(sound.mock.calls).toEqual([['roll']])
    trip.advance(2.2)
    expect(sound.mock.calls).toEqual([['roll'], ['stop']])
    trip.dispose()
  })

  it('starts one rolling recording at first contact and stops after settling, without replay', () => {
    const { body, sources } = setup(0, 1), sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
    trip.advance(0); trip.advance(.7)
    expect(sound).not.toHaveBeenCalled()
    trip.advance(1.25); trip.advance(1.25)
    trip.advance(1.49); trip.advance(1.73); trip.advance(2)
    expect(sound.mock.calls).toEqual([['roll'], ['stop']])
    trip.dispose(); trip.advance(3)
    expect(sound).toHaveBeenCalledTimes(2)
  })

  it('plays one recording for a large pool and stops it on cancellation', () => {
    const { body, sources } = setup(0, 20), sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
    trip.advance(0); trip.advance(1.3)
    expect(sound.mock.calls).toEqual([['roll']])
    trip.dispose()
    expect(sound.mock.calls).toEqual([['roll'], ['stop']])
  })

  it('does not replay a late roll after a suspended frame', () => {
    const { body, sources } = setup(), sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
    trip.advance(20)
    expect(sound.mock.calls).toEqual([['stop']])
    trip.dispose()
  })

  it.each([0, Math.PI / 2, Math.PI, -Math.PI / 2])('flies back to exact board sockets at yaw %s after the tray lands', yaw => {
    const { body, sources } = setup(yaw)
    const picking = sources.map(source => source.children[0].raycast)
    const trip = new AttackDiceLoading(sources, body, interior, 0)
    trip.advance(3)
    const home = body.position.clone()
    body.position.set(0, 2, 0)
    expect(trip.advanceReturn(4)).toBe(false)
    expect(sources.every(source => !source.visible)).toBe(true)
    body.position.copy(home)
    // Home may have a different equivalent rotation after the tray's flight.
    body.rotation.y += Math.PI * 2
    const before = trip.group.children.map(copy => copy.position.clone())
    trip.beginReturn(5)
    expect(trip.advanceReturn(5)).toBe(false)
    trip.group.children.forEach((copy, i) => expect(copy.position.equals(before[i])).toBe(true))
    expect(trip.advanceReturn(5.5)).toBe(false)
    expect(sources.every(source => !source.visible)).toBe(true)
    expect(trip.advanceReturn(6.06)).toBe(false)
    expect(sources[0].visible).toBe(true)
    expect(sources[3].visible).toBe(false)
    expect(trip.advanceReturn(6.4)).toBe(true)
    body.updateWorldMatrix(true, true)
    sources.forEach((source, i) => {
      source.updateWorldMatrix(true, true)
      const copy = trip.group.children[i]
      expect(copy.visible).toBe(false)
      expect(source.visible).toBe(true)
      expect(source.children[0].raycast).toBe(picking[i])
      copy.children[0].matrixWorld.elements.forEach((value, j) => expect(value).toBeCloseTo(source.matrixWorld.elements[j]))
    })
    trip.dispose()
    expect(body.children).toHaveLength(0)
  })

  it('returns smoothly from a canceled loading arc, and safely cleans up a canceled return', () => {
    const { body, sources } = setup()
    const trip = new AttackDiceLoading(sources, body, interior, 0)
    trip.advance(.6)
    body.updateWorldMatrix(true, true)
    const positions = trip.group.children.map(copy => copy.position.clone())
    trip.beginReturn(.6)
    trip.beginReturn(.8) // Repeated requests must not restart the return.
    trip.advanceReturn(.6)
    trip.group.children.forEach((copy, i) => expect(copy.position.equals(positions[i])).toBe(true))
    trip.advanceReturn(.9)
    trip.dispose(); trip.dispose()
    expect(sources.every(source => source.visible)).toBe(true)
    expect(body.children).toHaveLength(0)
    const again = new AttackDiceLoading(sources, body, interior, 2)
    expect(again.readyToDepart(2)).toBe(false)
    again.dispose()
  })

  it('unloads an empty tray immediately', () => {
    const { body } = setup()
    const trip = new AttackDiceLoading([], body, interior, 0)
    trip.beginReturn(1)
    expect(trip.advanceReturn(1)).toBe(true)
    trip.dispose()
  })

  it('sounds each socket exactly at its staggered landing, never while flying back', () => {
    const { body, sources } = setup(), sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
    trip.advance(3)
    sound.mockClear()
    trip.beginReturn(5)
    trip.advanceReturn(5.8)
    expect(sound).not.toHaveBeenCalled()
    trip.advanceReturn(6.051)
    expect(sound.mock.calls).toEqual([['slot', 0]])
    trip.advanceReturn(6.051)
    trip.advanceReturn(6.14); trip.advanceReturn(6.23); trip.advanceReturn(6.31)
    expect(sound.mock.calls).toEqual([['slot', 0], ['slot', 1], ['slot', 2], ['slot', 3], ['slotsDone']])
    trip.advanceReturn(8); trip.dispose()
    expect(sound).toHaveBeenCalledTimes(5)
  })

  it('does not play a backlog of socket sounds after a suspended return', () => {
    const { body, sources } = setup(), sound = vi.fn()
    const trip = new AttackDiceLoading(sources, body, interior, 0, sound)
    trip.advance(3); sound.mockClear()
    trip.beginReturn(5)
    expect(trip.advanceReturn(20)).toBe(true)
    expect(sound).not.toHaveBeenCalled()
    trip.dispose()
  })
})
