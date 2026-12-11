import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { SEAM_DISC_RADIUS, WALL_INNER_RADIUS } from './arenaSandRing'

const wall = JSON.parse(readFileSync('public/models/arena/perimeter/manifest.json', 'utf8')) as {
  tileCornerExtent: number
  innerRadius: number
  outerRadius: number
}

it('keeps the seam grout under the tiles and inside the wall', () => {
  expect(WALL_INNER_RADIUS).toBe(wall.innerRadius)
  expect(SEAM_DISC_RADIUS).toBeGreaterThan(wall.tileCornerExtent)
  expect(SEAM_DISC_RADIUS).toBeLessThan(wall.innerRadius)
  expect(SEAM_DISC_RADIUS).toBeLessThan(wall.outerRadius)
})
