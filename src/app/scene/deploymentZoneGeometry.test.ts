import { describe, expect, it } from 'vitest'
import { deploymentHexes } from '../../rules'
import {
  outlinePolylines,
  perimeterEdges,
  perimeterLoops,
} from './deploymentZoneGeometry'

describe('deployment zone geometry', () => {
  it('uses the 5+6 gate-edge columns for team A', () => {
    const hexes = deploymentHexes('A')
    const byQ = new Map<number, number>()
    for (const h of hexes) byQ.set(h.q, (byQ.get(h.q) ?? 0) + 1)
    const qs = [...byQ.keys()].sort((a, b) => a - b)
    expect(qs).toHaveLength(2)
    expect(byQ.get(qs[0]!)).toBe(5)
    expect(byQ.get(qs[1]!)).toBe(6)
  })

  it('welds into one closed perimeter around the gate zone', () => {
    const hexes = deploymentHexes('A')
    const edges = perimeterEdges(hexes, 1)
    expect(edges.length).toBe(28)
    const loops = perimeterLoops(hexes, 1)
    expect(loops).toHaveLength(1)
    expect(loops[0]!.length).toBe(28)
    const lines = outlinePolylines(hexes, 1, 0.1)
    expect(lines).toHaveLength(1)
    // Closed polyline repeats the first point.
    expect(lines[0]!.length).toBe(29)
  })

  it('omits the shared edge between adjacent zone hexes', () => {
    const hexes = [
      { q: 0, r: 0 },
      { q: 1, r: 0 },
    ]
    expect(perimeterEdges(hexes, 1).length).toBe(10)
    expect(perimeterLoops(hexes, 1)).toHaveLength(1)
  })
})
