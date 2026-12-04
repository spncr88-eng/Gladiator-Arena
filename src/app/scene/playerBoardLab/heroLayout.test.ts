import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createLayout, defaults } from './layout'
import { HERO, cubePositions, diePositions, heroOccupiedRects, shownCount } from './heroLayout'
import { deckGeometry, pocketRects } from './heroGeometry'

const layout = createLayout('hero', defaults('hero'))
describe('hero board physical clearances', () => {
  it('fits the larger 70 × 120 card with clearance and separate engraved labels', () => {
    const gladiator = layout.cards.find(c => c.id === 'gladiator')!
    expect(gladiator.width / HERO.unitsPerMm).toBeCloseTo(70)
    expect(gladiator.depth / HERO.unitsPerMm).toBeCloseTo(120)
    const occupied = heroOccupiedRects(layout)
    for (let i = 0; i < occupied.length; i++) {
      const a = occupied[i]
      expect(Math.abs(a.x) + a.width / 2, `${a.name} width`).toBeLessThan(7.4)
      expect(Math.abs(a.z) + a.depth / 2, `${a.name} depth`).toBeLessThan(4.85)
      for (const b of occupied.slice(i + 1)) {
        const overlap = Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
        expect(overlap, `${a.name} and ${b.name}`).toBe(false)
      }
    }
  })
  it('holds ten full-sized dice and twelve true cubes with positive gaps', () => {
    for (const track of layout.tracks) {
      const positions = track.kind === 'dice' ? diePositions(track) : cubePositions(track)
      const half = (track.kind === 'dice' ? HERO.diceDiameter : HERO.cubeEdge) / 2
      expect(positions).toHaveLength(track.kind === 'dice' ? 10 : 12)
      for (let i = 0; i < positions.length; i++) {
        const p = positions[i]
        expect(Math.abs(p.x - track.x) + half).toBeLessThan(track.width / 2 - 0.05)
        expect(Math.abs(p.z - track.z) + half).toBeLessThan(track.depth / 2 - 0.05)
        for (const q of positions.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(half * 2 + 0.025)
      }
      expect(shownCount(track, 'full')).toBe(positions.length)
    }
    expect(shownCount(layout.tracks[0], 'starting')).toBe(6)
  })
  it('cuts real holes through the top slab at every component recess', () => {
    const geometry = deckGeometry(15.2, 10.2, pocketRects(layout))
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(geometry, material); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.215; mesh.updateMatrixWorld()
    const ray = new THREE.Raycaster()
    for (const pocket of pocketRects(layout)) {
      ray.set(new THREE.Vector3(pocket.x, 2, pocket.z), new THREE.Vector3(0, -1, 0))
      expect(ray.intersectObject(mesh), `Recess at ${pocket.x},${pocket.z}`).toHaveLength(0)
    }
    ray.set(new THREE.Vector3(0, 2, -4.75), new THREE.Vector3(0, -1, 0))
    expect(ray.intersectObject(mesh)[0].point.y).toBeCloseTo(HERO.topY, 4)
    geometry.dispose(); material.dispose()
  })
})
