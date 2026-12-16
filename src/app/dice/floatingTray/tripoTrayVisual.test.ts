import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { DEFAULT_FLOATING_TRAY, floatingTrayInterior } from './floatingTrayTypes'
import { fitTripoGeometry, requestedTrayVisual, createTripoMaterial } from './tripoTrayVisual'

function importedGeometry() {
  const bytes = readFileSync('public/models/props/floating-tray/tripo-experimental.glb')
  const length = bytes.readUInt32LE(12)
  const doc = JSON.parse(bytes.subarray(20, 20 + length).toString())
  const accessor = doc.accessors[0], view = doc.bufferViews[accessor.bufferView]
  const positions = new Float32Array(bytes.buffer, bytes.byteOffset + 28 + length + view.byteOffset, accessor.count * 3).slice()
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3))
}

describe('experimental Tripo visual shell', () => {
  it('defaults to the approved wooden tray and keeps other shells opt-in', () => {
    expect(requestedTrayVisual('')).toBe('wooden')
    expect(requestedTrayVisual('?tray=invalid')).toBe('wooden')
    expect(requestedTrayVisual('?tray=original')).toBe('original')
    expect(requestedTrayVisual('?tray=tripo')).toBe('tripo')
  })
  it('has a flat imported rolling surface and matches the original outer dimensions', () => {
    const geometry = importedGeometry()
    geometry.computeBoundingBox()
    const size = geometry.boundingBox!.getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(4.4, 3)
    expect(size.z).toBeCloseTo(3.2, 3)
    expect(size.y).toBeCloseTo(.5, 3)
    const p = geometry.getAttribute('position')
    let floorVertices = 0
    for (let i=0;i<p.count;i++) {
      expect(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))).toBe(true)
      if (Math.abs(p.getX(i)) < 1.4 && Math.abs(p.getZ(i)) < .7 && p.getY(i) > .04) {
        expect(p.getY(i)).toBeCloseTo(.08, 6)
        floorVertices++
      }
    }
    expect(floorVertices).toBeGreaterThan(20)
    geometry.dispose()
  })
  it('keeps the floor aligned when the live attack tray uses smaller walls and footprint', () => {
    const source = importedGeometry()
    const before = source.getAttribute('position').array.slice()
    const params = { ...DEFAULT_FLOATING_TRAY, width:3.52, depth:2.56, wallHeight:.336 }
    const contract = floatingTrayInterior(params)
    const fitted = fitTripoGeometry(source, params)
    const p = fitted.getAttribute('position')
    for(let i=0;i<p.count;i++) if(Math.abs(p.getX(i)) < 1 && Math.abs(p.getZ(i)) < .5 && p.getY(i) > .04)
      expect(p.getY(i)).toBeCloseTo(contract.floorY,6)
    expect(source.getAttribute('position').array).toEqual(before)
    expect(floatingTrayInterior(params)).toEqual(contract)
    source.dispose(); fitted.dispose()
  })
  it('isolates team color uniforms across player trays without mutating the shared asset', () => {
    const source = new THREE.MeshStandardMaterial()
    const a = createTripoMaterial(source), b = createTripoMaterial(source)
    a.teamColor.value.set('#c4392b')
    expect(a.teamColor.value.getHexString()).toBe('c4392b')
    expect(b.teamColor.value.getHexString()).toBe('0034ff')
    expect(a.material).not.toBe(source)
    a.material.dispose(); b.material.dispose(); source.dispose()
  })
})
