import { describe, expect, it } from 'vitest'
import { deploymentHexes } from '../../rules'
import {
  buildPerimeterRibbonGeometry,
  perimeterEdges,
  perimeterLoops,
} from './deploymentZoneGeometry'

describe('deployment zone geometry', () => {
  it('builds a closed perimeter for a team gate zone', () => {
    const hexes = deploymentHexes('A')
    const edges = perimeterEdges(hexes, 1)
    expect(edges.length).toBeGreaterThan(0)
    const loops = perimeterLoops(hexes, 1)
    expect(loops.length).toBeGreaterThan(0)
    expect(loops[0]!.length).toBeGreaterThanOrEqual(3)
    const ribbon = buildPerimeterRibbonGeometry(loops, 0.1, 0.04)
    expect(ribbon.positions.length).toBeGreaterThan(0)
    expect(ribbon.indices.length).toBeGreaterThan(0)
  })

  it('omits shared edges between adjacent zone hexes', () => {
    const hexes = [
      { q: 0, r: 0 },
      { q: 1, r: 0 },
    ]
    const edges = perimeterEdges(hexes, 1)
    // Two hexes share one edge → 6+6-2 = 10 directed? we store one undirected exterior edge each → 10
    expect(edges.length).toBe(10)
  })
})
