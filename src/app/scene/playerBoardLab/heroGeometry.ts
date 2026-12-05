import * as THREE from 'three'
import type { BoardLayout, Rect } from './layout'
import { HERO, reactionSlots } from './heroLayout'

export function chamferPath(width: number, depth: number, cut = 0.06, x = 0, y = 0): THREE.Shape {
  const w = width / 2, h = depth / 2, c = Math.min(cut, w / 2, h / 2)
  const points = [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c],
    [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]]
  return new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px + x, py + y)))
}

export function pocketRects(layout: BoardLayout): Rect[] {
  return [
    ...layout.cards.map(c => ({ ...c, width: c.width + HERO.cardClearance, depth: c.depth + HERO.cardClearance })),
    ...layout.tracks,
    ...reactionSlots(layout.reactions).map(c => ({ ...c, width: c.width + HERO.cardClearance, depth: c.depth + HERO.cardClearance })),
  ]
}

export function deckGeometry(width: number, depth: number, pockets: Rect[]): THREE.ExtrudeGeometry {
  const shape = chamferPath(width, depth, 0.22)
  for (const p of pockets) shape.holes.push(new THREE.Path(chamferPath(p.width, p.depth, 0.065, p.x, -p.z).getPoints().reverse()))
  const uv: THREE.UVGenerator = {
    generateTopUV: (_g, v, a, b, c) => [a, b, c].map(i => new THREE.Vector2(v[i * 3] / width + 0.5, v[i * 3 + 1] / depth + 0.5)),
    generateSideWallUV: (_g, v, a, b, c, d) => [a, b, c, d].map(i => new THREE.Vector2((v[i * 3] + v[i * 3 + 1]) * 0.35, v[i * 3 + 2] * 5)),
  }
  return new THREE.ExtrudeGeometry(shape, { steps: 1, depth: 0.08, bevelEnabled: true,
    bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 4, UVGenerator: uv })
}

export function rimGeometry(width: number, depth: number, rim = 0.055): THREE.ExtrudeGeometry {
  const shape = chamferPath(width + rim * 2, depth + rim * 2, 0.085)
  shape.holes.push(new THREE.Path(chamferPath(width, depth, 0.065).getPoints().reverse()))
  return new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true,
    bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, steps: 1 })
}
