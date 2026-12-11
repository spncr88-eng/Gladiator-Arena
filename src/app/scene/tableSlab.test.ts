import { expect, it } from 'vitest'
import { TABLE } from './TableSurface'
import { createTableSlabGeometry } from './tableSlab'

it('keeps the playing surface perfectly flat and inside the table', () => {
  const geometry = createTableSlabGeometry(TABLE)
  const position = geometry.attributes.position
  expect(position).toBeTruthy()
  let maxY = -Infinity
  let maxX = 0
  let maxZ = 0
  for (let i = 0; i < position.count; i++) {
    maxY = Math.max(maxY, position.getY(i))
    maxX = Math.max(maxX, Math.abs(position.getX(i)))
    maxZ = Math.max(maxZ, Math.abs(position.getZ(i)))
  }
  const top: { x: number; z: number }[] = []
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    expect(y).toBeLessThanOrEqual(TABLE.topY + 0.0001)
    if (Math.abs(y - maxY) < 0.0001) top.push({ x: position.getX(i), z: position.getZ(i) })
  }
  expect(maxY).toBeCloseTo(TABLE.topY, 5)
  expect(top.length).toBeGreaterThan(3)
  const spanX = Math.max(...top.map((p) => Math.abs(p.x)))
  const spanZ = Math.max(...top.map((p) => Math.abs(p.z)))
  // The flat cap reaches almost to the rim. A quad has no center vertex; the face is still one plane.
  expect(spanX).toBeGreaterThan(TABLE.width / 2 - 0.2)
  expect(spanZ).toBeGreaterThan(TABLE.depth / 2 - 0.2)
  expect(maxX).toBeLessThanOrEqual(TABLE.width / 2 + 0.001)
  expect(maxZ).toBeLessThanOrEqual(TABLE.depth / 2 + 0.001)
  expect(maxX).toBeGreaterThan(TABLE.width / 2 - 0.02)
  const normal = geometry.attributes.normal
  expect(normal).toBeTruthy()
  let upright = 0
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getY(i) - maxY) > 0.0001) continue
    if (normal.getY(i) < 0.5) continue
    upright += 1
    expect(normal.getX(i)).toBeCloseTo(0, 5)
    expect(normal.getY(i)).toBeCloseTo(1, 5)
    expect(normal.getZ(i)).toBeCloseTo(0, 5)
  }
  expect(upright).toBeGreaterThan(2)
  geometry.dispose()
})
