import { expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { dropSurfaceY } from './dropSurface'

it('lands on the surface without raycasting movable pieces or distant meshes', () => {
  const scene = new THREE.Scene()
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, .2, 10))
  const distant = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))
  distant.position.x = 20
  const piece = new THREE.Group()
  piece.userData.tabletopPiece = true
  const card = new THREE.Mesh(new THREE.BoxGeometry(1, .1, 1))
  card.position.y = 1
  piece.add(card)
  scene.add(floor, distant, piece)
  scene.updateMatrixWorld(true)
  const distantRaycast = vi.spyOn(distant, 'raycast')
  const cardRaycast = vi.spyOn(card, 'raycast')
  expect(dropSurfaceY(scene, 0, 0)).toBeCloseTo(.1)
  expect(distantRaycast).not.toHaveBeenCalled()
  expect(cardRaycast).not.toHaveBeenCalled()
  expect(dropSurfaceY(scene, -20, 0)).toBe(-.02)
})

it('skips geometry underneath a known landing surface and refreshes moved bounds', () => {
  const scene=new THREE.Scene()
  const top=new THREE.Mesh(new THREE.BoxGeometry(2,.2,2))
  top.position.y=1
  const bottom=new THREE.Mesh(new THREE.BoxGeometry(2,.2,2))
  scene.add(top,bottom);scene.updateMatrixWorld(true)
  const bottomRaycast=vi.spyOn(bottom,'raycast')
  expect(dropSurfaceY(scene,0,0)).toBeCloseTo(1.1)
  expect(bottomRaycast).not.toHaveBeenCalled()
  top.position.x=10;scene.updateMatrixWorld(true)
  expect(dropSurfaceY(scene,0,0)).toBeCloseTo(.1)
})
