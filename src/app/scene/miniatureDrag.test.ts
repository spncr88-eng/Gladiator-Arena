import { describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { MiniatureDrag, DRAG_LIFT } from './miniatureDrag'
import { TabletopMotion } from './tabletopMotion'

function setup(view: number[]) {
  const camera = new THREE.PerspectiveCamera(40, 1.5, 0.1, 100)
  camera.position.set(view[0], view[1], view[2])
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const rayAt = (pointer: { x: number; y: number }) => {
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(new THREE.Vector2(pointer.x, pointer.y), camera)
    return raycaster.ray
  }
  const hit = new THREE.Vector3(-1, 0.8, 0)
  const cursor = hit.clone().project(camera)
  const motion = new TabletopMotion({ a: { x: -1, z: 0 }, b: { x: 2, z: 0 } })
  const drag = new MiniatureDrag(motion, 'a', hit, rayAt(cursor), cursor)
  return { motion, drag, cursor, rayAt }
}

describe('miniature grab and release', () => {
  for (const view of [[0, 8, 15], [10, 25, 12]]) {
    it(`lifts straight up without moving either base at camera ${view}`, () => {
      const { motion, drag, cursor, rayAt } = setup(view)
      expect(drag.height).toBe(DRAG_LIFT)
      expect(motion.positions).toEqual({ a: { x: -1, z: 0 }, b: { x: 2, z: 0 } })
      drag.update(rayAt(cursor), cursor)
      expect(motion.positions.a).toEqual({ x: -1, z: 0 })
      const next = { x: cursor.x + 0.000001, y: cursor.y }
      drag.update(rayAt(next), next)
      expect(Math.hypot(motion.positions.a.x + 1, motion.positions.a.z)).toBeLessThan(0.0001)
    })
    it(`commits the exact preview without another collision solve at camera ${view}`, () => {
      const { motion, drag, cursor, rayAt } = setup(view)
      const target = { x: cursor.x + 0.12, y: cursor.y + 0.05 }
      drag.update(rayAt(target), target)
      const preview = structuredClone(motion.positions)
      const move = vi.spyOn(motion, 'move')
      expect(drag.finish(rayAt(target), target)).toEqual(preview)
      expect(move).not.toHaveBeenCalled()
      expect(drag.height).toBe(0)
    })

    it(`lowers vertically, keeps moving, and raises without an XZ jump at camera ${view}`, () => {
      const { motion, drag, cursor, rayAt } = setup(view)
      const target = { x: cursor.x + 0.08, y: cursor.y + 0.04 }
      drag.update(rayAt(target), target)
      const raisedPosition = { ...motion.positions.a }
      drag.setLowered(true, rayAt(target), target)
      expect(drag.height).toBe(0)
      expect(motion.positions.a).toEqual(raisedPosition)
      const next = { x: target.x - 0.05, y: target.y }
      drag.update(rayAt(next), next)
      expect(motion.positions.a).not.toEqual(raisedPosition)
      const loweredPosition = { ...motion.positions.a }
      drag.setLowered(false, rayAt(next), next)
      expect(drag.height).toBe(DRAG_LIFT)
      expect(motion.positions.a).toEqual(loweredPosition)
      drag.setLowered(true, rayAt(next), next)
      expect(drag.finish(rayAt(next), next)?.a).toEqual(loweredPosition)
    })
  }

  it('flushes a fast release between animation frames exactly once', () => {
    const { motion, drag, cursor, rayAt } = setup([0, 8, 15])
    const target = { x: cursor.x + 0.08, y: cursor.y }
    const before = { ...motion.positions.a }
    const move = vi.spyOn(motion, 'move')
    const positions = drag.finish(rayAt(target), target)
    expect(positions?.a).not.toEqual(before)
    expect(move).toHaveBeenCalledTimes(1)
    expect(positions).toEqual(motion.positions)
  })

  it('keeps even a short visible drag instead of restoring its pickup position', () => {
    const { drag, cursor, rayAt } = setup([0, 8, 15])
    const target = { x: cursor.x + 0.0001, y: cursor.y }
    drag.update(rayAt(target), target)
    expect(drag.finish(rayAt(target), target)).not.toBeNull()
  })

  it('leaves a click in place and restores cancelled grabs', () => {
    const { motion, drag, cursor, rayAt } = setup([0, 8, 15])
    expect(drag.finish(rayAt(cursor), cursor)).toBeNull()
    expect(motion.positions.a).toEqual({ x: -1, z: 0 })
    const again = setup([0, 8, 15])
    const target = { x: again.cursor.x + 0.1, y: again.cursor.y }
    again.drag.update(again.rayAt(target), target)
    again.drag.setLowered(true, again.rayAt(target), target)
    again.drag.cancel()
    expect(again.motion.positions.a).toEqual({ x: -1, z: 0 })
  })

  it('can start a grab already lowered', () => {
    const { motion, cursor, rayAt } = setup([0, 8, 15])
    motion.cancel()
    const drag = new MiniatureDrag(motion, 'a', new THREE.Vector3(-1, 0.8, 0), rayAt(cursor), cursor, true)
    expect(drag.height).toBe(0)
    expect(motion.positions.a.x).toBeCloseTo(-1)
    expect(motion.positions.a.z).toBeCloseTo(0)
  })
})
