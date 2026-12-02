/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ARENA_CONFIG } from '../../data'
import { hexesInRadius, hexToWorld } from './hexMath'
import { TILE_METRICS } from './beveledHexGeometry'

describe('exported Roman wall details', () => {
  const bytes = readFileSync('public/models/arena/perimeter/roman-wall-details.glb')
  const jsonLength = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength))
  const dataStart = 20 + jsonLength + 8

  it('keeps all decoration clear of tile corners and inside the board base', () => {
    const tileExtent = Math.max(...hexesInRadius(ARENA_CONFIG.radius).flatMap((hex) => {
      const [x, , z] = hexToWorld(hex, 1)
      return Array.from({ length: 6 }, (_, k) => Math.hypot(
        x + TILE_METRICS.outerScale * Math.cos(k * Math.PI / 3),
        z + TILE_METRICS.outerScale * Math.sin(k * Math.PI / 3),
      ))
    }))
    let minRadius = Infinity, maxRadius = 0, minY = Infinity, maxY = -Infinity
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      const accessor = gltf.accessors[primitive.attributes.POSITION]
      const view = gltf.bufferViews[accessor.bufferView]
      for (let i = 0; i < accessor.count; i++) {
        const offset = dataStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + i * (view.byteStride ?? 12)
        const x = bytes.readFloatLE(offset), y = bytes.readFloatLE(offset + 4), z = bytes.readFloatLE(offset + 8)
        minRadius = Math.min(minRadius, Math.hypot(x, z))
        maxRadius = Math.max(maxRadius, Math.hypot(x, z))
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    }
    expect(minRadius - tileExtent).toBeGreaterThan(0.08)
    expect(maxRadius).toBeLessThan(ARENA_CONFIG.radius * 2.2)
    expect(maxY).toBeCloseTo(0.94, 5)
    expect(minY).toBeGreaterThan(0.20)
  })

  it('exports static, UV-mapped sections compatible with camera cutaways', () => {
    expect(gltf.animations ?? []).toHaveLength(0)
    expect(gltf.meshes.length).toBeLessThanOrEqual(24)
    for (const node of gltf.nodes.filter((node: { mesh?: number }) => node.mesh !== undefined)) {
      expect(node.name).toMatch(/^(Stone|Plaster|Gold|Fabric)_S[0-7]$/)
    }
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      expect(primitive.attributes.TEXCOORD_0).toBeDefined()
      expect(primitive.attributes.NORMAL).toBeDefined()
    }
  })
})
