import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from './floatingTrayTypes'
import { fitWoodenGeometry } from './woodenTrayVisual'
import { requestedTrayVisual } from './tripoTrayVisual'

function importedGeometry() {
  const bytes = readFileSync('public/models/props/floating-tray/wooden-tray.glb')
  const length = bytes.readUInt32LE(12)
  const doc = JSON.parse(bytes.subarray(20, 20 + length).toString())
  const geometry = new THREE.BufferGeometry()
  for (const [name, index] of [['position', 0], ['normal', 1]] as const) {
    const accessor = doc.accessors[index], view = doc.bufferViews[accessor.bufferView]
    const values = new Float32Array(bytes.buffer, bytes.byteOffset + 28 + length + view.byteOffset, accessor.count * 3).slice()
    geometry.setAttribute(name, new THREE.BufferAttribute(values, 3))
  }
  return geometry
}

describe('approved wooden tray', () => {
  it('is the default while preserving explicit review options', () => {
    expect(requestedTrayVisual('?tray=wooden')).toBe('wooden')
    expect(requestedTrayVisual('?tray=tripo')).toBe('tripo')
    expect(requestedTrayVisual('?tray=original')).toBe('original')
    expect(requestedTrayVisual('')).toBe('wooden')
    expect(requestedTrayVisual('?tray=invalid')).toBe('wooden')
  })
  it.each([1, .8])('fits the existing footprint and dice contact plane at scale %s', scale => {
    const source = importedGeometry(), before = source.getAttribute('position').array.slice()
    const tray = DEFAULT_FLOATING_TRAY
    const params = {
      ...tray, width: tray.width * scale, depth: tray.depth * scale,
      wallHeight: tray.wallHeight * scale, wallThickness: tray.wallThickness * scale,
      cornerChamfer: tray.cornerChamfer * scale,
    }
    const contract = floatingTrayInterior(params)
    const fitted = fitWoodenGeometry(source, params), p = fitted.getAttribute('position'), n = fitted.getAttribute('normal')
    const size = fitted.boundingBox!.getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(params.width, 4)
    expect(size.z).toBeCloseTo(params.depth, 3)
    expect(fitted.boundingBox!.max.y).toBeCloseTo(params.floorThickness + params.wallHeight, 4)
    let floorVertices = 0, maxFloorError = 0, maxNormalError = 0
    for (let i = 0; i < p.count; i++) {
      if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) throw Error('Non-finite fitted vertex')
      maxNormalError = Math.max(maxNormalError, Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1))
      if (Math.abs(p.getX(i)) < contract.halfW * .7 && Math.abs(p.getZ(i)) < contract.halfD * .7 && p.getY(i) > params.floorThickness / 2 && n.getY(i) > .85) {
        maxFloorError = Math.max(maxFloorError, Math.abs(p.getY(i) - contract.floorY)); floorVertices++
      }
    }
    expect(floorVertices).toBeGreaterThan(100)
    expect(maxFloorError).toBeLessThan(.000001)
    expect(maxNormalError).toBeLessThan(.000001)
    expect(source.getAttribute('position').array).toEqual(before)
    expect(floatingTrayInterior(params)).toEqual(contract)
    source.dispose(); fitted.dispose()
  })
})
