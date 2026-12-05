import { describe, expect, it } from 'vitest'
import { BASE_DIAMETER, TabletopMotion } from './tabletopMotion'

const separated = (motion: TabletopMotion) => {
  const points = Object.values(motion.positions)
  for (let a = 0; a < points.length; a++) for (let b = a + 1; b < points.length; b++) {
    expect(Math.hypot(points[a].x - points[b].x, points[a].z - points[b].z)).toBeGreaterThanOrEqual(BASE_DIAMETER - 0.0001)
  }
}
describe('tabletop base collisions', () => {
  it('pushes the other miniature and never tunnels through it on a fast drag', () => {
    const motion = new TabletopMotion({ a: { x: -3, z: 0 }, b: { x: 0, z: 0 } })
    motion.move('a', { x: 2, z: 0 })
    expect(motion.positions.b.x).toBeGreaterThan(2)
    expect(motion.positions.a.x).toBeCloseTo(2)
    separated(motion)
  })
  it('handles exact-center drops and propagates a push through multiple bases', () => {
    const motion = new TabletopMotion({ a: { x: -2, z: 0 }, b: { x: 0, z: 0 }, c: { x: 1.2, z: 0 } })
    motion.move('a', { x: 0, z: 0 })
    expect(motion.positions.c.x).toBeGreaterThan(1.2)
    separated(motion)
  })
  it('blocks an edge push instead of overlapping or pushing a piece outside', () => {
    const motion = new TabletopMotion({ a: { x: 3, z: 0 }, b: { x: 5.5, z: 0 } })
    motion.move('a', { x: 5.8, z: 0 })
    expect(motion.positions.a.x).toBeLessThan(5.8)
    separated(motion)
  })
  it('restores all displaced pieces when a drag is cancelled', () => {
    const positions = { a: { x: -2, z: 0 }, b: { x: 0, z: 0 } }
    const motion = new TabletopMotion(positions)
    motion.begin()
    motion.move('a', { x: 0, z: 0 })
    motion.cancel()
    expect(motion.positions).toEqual(positions)
  })
})
