/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ARENA_CONFIG } from '../../data'
import { hexesInRadius, hexToWorld } from './hexMath'
import { TILE_METRICS } from './beveledHexGeometry'

describe('exported circular wall foundation', () => {
  const bytes = readFileSync('public/models/arena/perimeter/circular-perimeter.glb')
  const jsonLength = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength))
  const dataStart = 20 + jsonLength + 8
  const vertices: number[][] = []
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION]
    const view = gltf.bufferViews[accessor.bufferView]
    for (let i = 0; i < accessor.count; i++) {
      const offset = dataStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + i * (view.byteStride ?? 12)
      vertices.push([bytes.readFloatLE(offset), bytes.readFloatLE(offset + 4), bytes.readFloatLE(offset + 8)])
    }
  }

  it('clears every actual tile corner and fits the current board base', () => {
    let tileExtent = 0
    for (const hex of hexesInRadius(ARENA_CONFIG.radius)) {
      const [x, , z] = hexToWorld(hex, 1)
      for (let k = 0; k < 6; k++) {
        tileExtent = Math.max(tileExtent, Math.hypot(
          x + TILE_METRICS.outerScale * Math.cos(k * Math.PI / 3),
          z - TILE_METRICS.outerScale * Math.sin(k * Math.PI / 3),
        ))
      }
    }
    const radii = vertices.map(([x, , z]) => Math.hypot(x, z))
    expect(Math.min(...radii) - tileExtent).toBeGreaterThan(0.15)
    expect(Math.max(...radii)).toBeLessThan(ARENA_CONFIG.radius * 2.2)
  })

  it('keeps the foundation low and exports only two textured meshes', () => {
    expect(gltf.meshes).toHaveLength(2)
    expect(Math.max(...vertices.map((v) => v[1]))).toBeCloseTo(0.34, 5)
    expect(Math.min(...vertices.map((v) => v[1]))).toBeGreaterThanOrEqual(-0.00001)
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      expect(primitive.attributes.TEXCOORD_0).toBeDefined()
      expect(primitive.attributes.NORMAL).toBeDefined()
    }
  })
})
