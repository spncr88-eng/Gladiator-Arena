import { describe, expect, it } from 'vitest'
import { BASE_DIAMETER, TabletopMotion } from './tabletopMotion'

const separated = (motion: TabletopMotion) => {
  const points = Object.values(motion.positions)
  for (let a = 0; a < points.length; a++) for (let b = a + 1; b < points.length; b++) {
    expect(Math.hypot(points[a].x - points[b].x, points[a].z - points[b].z)).toBeGreaterThanOrEqual(BASE_DIAMETER - 0.0001)
  }
}
describe('tabletop base collisions', () => {
  it('allows different-sized visible bases to meet without an oversized gap', () => {
    const motion = new TabletopMotion({ a: { x: -2, z: 0 }, b: { x: 0, z: 0 } }, { a: 0.4, b: 0.33 })
    motion.move('a', { x: -0.73, z: 0 })
    expect(motion.positions.a.x).toBeCloseTo(-0.73)
    expect(motion.positions.b.x).toBe(0)
    motion.move('a', { x: 0, z: 0 })
    expect(motion.positions.b.x - motion.positions.a.x).toBeCloseTo(0.73, 4)
  })
  it('does not reposition either base when an angled contact target is repeated on release', () => {
    const motion = new TabletopMotion({ a: { x: -2, z: 0 }, b: { x: 0, z: 0 } })
    motion.begin()
    motion.move('a', { x: -0.2, z: 0.2 })
    const preview = structuredClone(motion.positions)
    motion.move('a', { x: -0.2, z: 0.2 })
    expect(motion.finish()).toEqual(preview)
  })
  it('strongly resists a fast drag without tunnelling through the resting base', () => {
    const motion = new TabletopMotion({ a: { x: -3, z: 0 }, b: { x: 0, z: 0 } })
    motion.move('a', { x: 2, z: 0 })
    expect(motion.positions.b.x).toBeGreaterThan(0)
    expect(motion.positions.b.x).toBeLessThan(0.2)
    expect(motion.positions.a.x).toBeLessThan(0)
    separated(motion)
  })
  it('does not creep when the cursor stays still or the same drop target is submitted again', () => {
    const motion = new TabletopMotion({ a: { x: -2, z: 0 }, b: { x: 0, z: 0 } })
    motion.begin()
    motion.move('a', { x: 0, z: 0 })
    const restingX = motion.positions.b.x
    for (let i = 0; i < 30; i++) motion.move('a', { x: 0, z: 0 })
    expect(motion.positions.b.x).toBeCloseTo(restingX, 8)
    separated(motion)
  })
  it('resists repeated small pointer moves as well as one fast move', () => {
    const motion = new TabletopMotion({ a: { x: -3, z: 0 }, b: { x: 0, z: 0 } })
    motion.begin()
    for (let x = -2.9; x <= 2; x += 0.1) motion.move('a', { x, z: 0 })
    expect(motion.positions.b.x).toBeLessThan(0.2)
    separated(motion)
  })
  it('preserves separation in a cluster of touching bases', () => {
    const motion = new TabletopMotion({ a: { x: -2, z: 0 }, b: { x: 0, z: 0 }, c: { x: BASE_DIAMETER, z: 0 } })
    motion.move('a', { x: 0, z: 0 })
    expect(motion.positions.c.x).toBeLessThan(BASE_DIAMETER + 0.1)
    separated(motion)
  })
  it('blocks an edge push instead of overlapping or pushing a piece outside', () => {
    const motion = new TabletopMotion({ a: { x: 3, z: 0 }, b: { x: 5.5, z: 0 } })
    motion.move('a', { x: 5.8, z: 0 })
    expect(motion.positions.a.x).toBeLessThan(5.8)
    separated(motion)
  })
  it('allows dragging past the arena rim onto the table', () => {
    const motion = new TabletopMotion({ a: { x: 4, z: 0 } })
    motion.move('a', { x: 10, z: 0 })
    expect(motion.positions.a.x).toBeCloseTo(10)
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
