import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { HERO } from './heroLayout'
import { CONSOLES, REACTION_CARD, consoleWarnings, createConsoleLayout, type ConsoleId } from './consoleLayouts'
import { consolePlateGeometry } from './consolePlate'

describe('console player board proposals', () => {
  for (const id of Object.keys(CONSOLES) as ConsoleId[]) {
    const layout = createConsoleLayout(id)
    it(`${id} keeps real card footprints and seats every piece on the tablet`, () => {
      expect(consoleWarnings(layout), consoleWarnings(layout).join('; ')).toEqual([])
      for (const card of layout.cards.filter(card => card.kind === 'equipment')) {
        expect(card.width / HERO.unitsPerMm).toBeCloseTo(HERO.equipmentMm.width)
        expect(card.depth / HERO.unitsPerMm).toBeCloseTo(HERO.equipmentMm.height)
      }
      const gladiator = layout.cards.find(card => card.kind === 'gladiator')!
      expect(gladiator.width / HERO.unitsPerMm).toBeCloseTo(63)
      expect(gladiator.depth / HERO.unitsPerMm).toBeCloseTo(88)
      for (const card of layout.reactions) {
        expect(card.width).toBeCloseTo(REACTION_CARD.width)
        expect(card.depth).toBeCloseTo(REACTION_CARD.depth)
      }
      expect(new Set(layout.tracks.map(track => track.wells.length))).toEqual(new Set([id === 'open' ? 5 : id === 'bronze' ? 8 : 6]))
    })
  }

  it('opens card pockets through the iron plate (pyramid sockets are validated in the craft study)', () => {
    const layout = createConsoleLayout('iron')
    const geometry = consolePlateGeometry(layout, layout.slabs[0])
    const mesh = new THREE.Mesh(geometry)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.4
    mesh.updateMatrixWorld()
    const ray = new THREE.Raycaster()
    const slab = layout.slabs[0]
    ray.set(new THREE.Vector3(layout.cards[0].x, 2, layout.cards[0].z), new THREE.Vector3(0, -1, 0))
    expect(ray.intersectObject(mesh)).toHaveLength(0)
    ray.set(new THREE.Vector3(slab.x, 2, slab.z - slab.depth / 2 + 0.22), new THREE.Vector3(0, -1, 0))
    expect(ray.intersectObject(mesh).length).toBeGreaterThan(0)
    geometry.dispose()
  })
})
