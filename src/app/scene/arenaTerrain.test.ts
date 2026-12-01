/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import { hexesInRadius, hexToWorld } from './hexMath'
import { TILE_METRICS } from './beveledHexGeometry'

describe('exported decorative terrain', () => {
  const bytes = readFileSync('public/models/arena/terrain/terrain-border.glb')
  const jsonLength = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength))
  const dataStart = 28 + jsonLength
  const meshes: THREE.Mesh[] = []
  const positions: number[][] = []
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION]
    const view = gltf.bufferViews[accessor.bufferView]
    const values: number[] = []
    for (let i = 0; i < accessor.count; i++) {
      const offset = dataStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + i * (view.byteStride ?? 12)
      const p = [bytes.readFloatLE(offset), bytes.readFloatLE(offset + 4), bytes.readFloatLE(offset + 8)]
      positions.push(p)
      values.push(...p)
    }
    const indices = gltf.accessors[primitive.indices]
    const indexView = gltf.bufferViews[indices.bufferView]
    const indexOffset = dataStart + (indexView.byteOffset ?? 0) + (indices.byteOffset ?? 0)
    const indexSize = indices.componentType === 5125 ? 4 : 2
    const index = Array.from({ length: indices.count }, (_, i) => indexSize === 4
      ? bytes.readUInt32LE(indexOffset + i * 4) : bytes.readUInt16LE(indexOffset + i * 2))
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(values, 3))
    geometry.setIndex(index)
    meshes.push(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))
  }
  const ray = new THREE.Raycaster()
  function hitsAt(x: number, z: number) {
    ray.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0))
    return ray.intersectObjects(meshes).length
  }

  it('never covers a playable tile center and keeps relief below tile tops', () => {
    for (const hex of hexesInRadius(ARENA_CONFIG.radius)) {
      const [x, , z] = hexToWorld(hex, 1)
      expect(hitsAt(x, z)).toBe(0)
    }
    expect(Math.max(...positions.map((p) => p[1]))).toBeLessThan(TILE_METRICS.heightScale)
  })

  it('fills the whole circumference just inside the wall without extending outside it', () => {
    const wall = JSON.parse(readFileSync('public/models/arena/perimeter/manifest.json', 'utf8'))
    const radius = wall.innerRadius - 0.06
    for (let i = 0; i < 180; i++) {
      const angle = i * Math.PI / 90
      expect(hitsAt(radius * Math.cos(angle), radius * Math.sin(angle))).toBeGreaterThan(0)
    }
    expect(Math.max(...positions.map(([x, , z]) => Math.hypot(x, z)))).toBeLessThan(wall.innerRadius + 0.04)
  })

  it('uses only two static meshes with metric UVs and shading attributes', () => {
    expect(gltf.meshes).toHaveLength(2)
    expect(gltf.animations ?? []).toHaveLength(0)
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      expect(primitive.attributes.TEXCOORD_0).toBeDefined()
      expect(primitive.attributes.COLOR_0).toBeDefined()
      expect(primitive.attributes.NORMAL).toBeDefined()
    }
  })
})
