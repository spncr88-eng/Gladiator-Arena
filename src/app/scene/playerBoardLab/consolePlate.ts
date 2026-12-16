import * as THREE from 'three'
import { HERO } from './heroLayout'
import { chamferPath } from './heroGeometry'
import { halfD8Well } from './halfD8Well'
import type { ConsoleLayout, Frame } from './consoleLayouts'

/** Board surface. The plate thickness is exactly the D8 cup depth. */
export const PLATE_TOP = 0.36

function hosts(slab: Frame, x: number, z: number) {
  return Math.abs(x - slab.x) < slab.width / 2 - 0.02 && Math.abs(z - slab.z) < slab.depth / 2 - 0.02
}

function hexHole(centerX: number, centerZ: number) {
  const pts = halfD8Well().opening.map(point => new THREE.Vector2(centerX + point.x, -(centerZ + point.y)))
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const next = pts[(i + 1) % pts.length]
    area += pts[i].x * next.y - next.x * pts[i].y
  }
  if (area > 0) pts.reverse()
  return new THREE.Path(pts)
}

export function consolePlateGeometry(layout: ConsoleLayout, slab: Frame) {
  const shape = chamferPath(slab.width, slab.depth, 0.16, slab.x, -slab.z)
  const pocket = (rect: Frame) => {
    if (!hosts(slab, rect.x, rect.z)) return
    shape.holes.push(new THREE.Path(chamferPath(rect.width, rect.depth, Math.min(0.045, rect.width / 4, rect.depth / 4), rect.x, -rect.z).getPoints().reverse()))
  }
  for (const card of [...layout.cards, ...layout.reactions]) {
    pocket({ x: card.x, z: card.z, width: card.width + HERO.cardClearance, depth: card.depth + HERO.cardClearance })
  }
  for (const vital of layout.vitals) pocket(vital)
  for (const well of layout.tracks.flatMap(track => track.wells)) {
    if (hosts(slab, well.x, well.z)) shape.holes.push(hexHole(well.x, well.z))
  }
  return new THREE.ExtrudeGeometry(shape, { depth: halfD8Well().depth, bevelEnabled: false })
}
