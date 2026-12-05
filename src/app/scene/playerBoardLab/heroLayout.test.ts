import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createLayout, defaults } from './layout'
import { HERO, cubePositions, diePositions, heroOccupiedRects, shownCount } from './heroLayout'
import { deckGeometry, pocketRects } from './heroGeometry'

const layout = createLayout('hero', defaults('hero'))
describe('hero board physical clearances', () => {
  it('fits the standard 63 × 88 card with clearance and separate engraved labels', () => {
    const gladiator = layout.cards.find(c => c.id === 'gladiator')!
    expect(gladiator.width / HERO.unitsPerMm).toBeCloseTo(63)
    expect(gladiator.depth / HERO.unitsPerMm).toBeCloseTo(88)
    const occupied = heroOccupiedRects(layout)
    for (let i = 0; i < occupied.length; i++) {
      const a = occupied[i]
      expect(Math.abs(a.x) + a.width / 2, `${a.name} width`).toBeLessThan(layout.slabs[0].width / 2 - 0.18)
      expect(Math.abs(a.z) + a.depth / 2, `${a.name} depth`).toBeLessThan(layout.slabs[0].depth / 2 - 0.18)
      for (const b of occupied.slice(i + 1)) {
        const overlap = Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
        expect(overlap, `${a.name} and ${b.name}`).toBe(false)
      }
    }
  })
  it('fits all five equipment faces exactly and reduces the old board footprint', () => {
    const equipment = layout.cards.filter(c => c.id !== 'gladiator')
    expect(equipment).toHaveLength(5)
    for (const card of equipment) {
      expect(card.width / card.depth).toBeCloseTo(1070 / 1470)
      expect(card.width).toBe(equipment[0].width)
      expect(card.depth).toBe(equipment[0].depth)
      const pocket = pocketRects(layout).find(p => p.x === card.x && p.z === card.z)!
      expect(pocket.width - card.width).toBeCloseTo(HERO.cardClearance)
      expect(pocket.depth - card.depth).toBeCloseTo(HERO.cardClearance)
    }
    expect(layout.slabs[0].width * layout.slabs[0].depth).toBeLessThan(15.2 * 10.2 * 0.7)
  })
  it('holds ten full-sized dice and ten true cubes with positive gaps', () => {
    for (const track of layout.tracks) {
      const positions = track.kind === 'dice' ? diePositions(track) : cubePositions(track)
      const half = (track.kind === 'dice' ? HERO.diceDiameter : HERO.cubeEdge) / 2
      expect(positions).toHaveLength(10)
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
    const geometry = deckGeometry(layout.slabs[0].width, layout.slabs[0].depth, pocketRects(layout))
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(geometry, material); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.215; mesh.updateMatrixWorld()
    const ray = new THREE.Raycaster()
    for (const pocket of pocketRects(layout)) {
      ray.set(new THREE.Vector3(pocket.x, 2, pocket.z), new THREE.Vector3(0, -1, 0))
      expect(ray.intersectObject(mesh), `Recess at ${pocket.x},${pocket.z}`).toHaveLength(0)
    }
    ray.set(new THREE.Vector3(0, 2, -3.75), new THREE.Vector3(0, -1, 0))
    expect(ray.intersectObject(mesh)[0].point.y).toBeCloseTo(HERO.topY, 4)
    geometry.dispose(); material.dispose()
  })
})

