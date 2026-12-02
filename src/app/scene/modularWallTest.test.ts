import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { trimOriginalWall } from './modularWallGeometry'

describe('three-bay visual replacement', () => {
  it('removes only the far-side test sector without mutating cached geometry', () => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -5, 0, -5, -5.1, 0, -5, -5, 1, -5,
      5, 0, 5, 5.1, 0, 5, 5, 1, 5,
    ], 3))
    geometry.setIndex([0, 1, 2, 3, 4, 5])
    const mesh = new THREE.Mesh(geometry)
    mesh.updateMatrixWorld()
    const trimmed = trimOriginalWall(mesh)
    expect(Array.from(trimmed.index!.array)).toEqual([3, 4, 5])
    expect(geometry.index!.count).toBe(6)
    expect(trimmed.getAttribute('position')).not.toBe(geometry.getAttribute('position'))
  })
  it('uses the mesh world transform when identifying the test sector', () => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, .1,0,0, 0,1,0],3))
    const mesh = new THREE.Mesh(geometry)
    mesh.position.set(-5,0,-5)
    mesh.updateMatrixWorld()
    expect(trimOriginalWall(mesh).index!.count).toBe(0)
  })
})
