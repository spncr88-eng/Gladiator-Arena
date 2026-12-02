import type { HexCoord } from '../../data'
import { hexDistance, hexKey, hexNeighbors } from '../../rules'

/** Texture filenames 01–10 from the original artwork pack (1-indexed ids). */
export const STONE_TOP_FILES = [
  'stone_01_weathered_crack_color.png',
  'stone_02_warm_ochre_color.png',
  'stone_03_worn_scuffs_color.png',
  'stone_04_dusty_sandstone_color.png',
  'stone_05_golden_wear_color.png',
  'stone_06_fine_sword_scuffs_color.png',
  'stone_07_weathered_tan_color.png',
  'stone_08_dark_sandstone_color.png',
  'stone_09_branching_cracks_color.png',
  'stone_10_fine_fracture_color.png',
] as const

export const STONE_TOP_BASE = '/models/arena/original/stone_top'

/** Seven connected flat-top hexes (center + ring). */
export const STONE_TEST_CLUSTER: HexCoord[] = [
  { q: 0, r: 0 },
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
]

const COMMON_IDS = [0, 1, 2, 3, 4, 5, 6, 7] // tiles 01–08
const RARE_IDS = [8, 9] // tiles 09–10 conspicuous cracks

function hash2(q: number, r: number, salt = 0): number {
  let h = Math.imul(q + salt * 17, 73856093) ^ Math.imul(r - salt * 3, 19349663)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return h >>> 0
}

/**
 * Stable per-cell stone variant + 60° UV rotation steps.
 * Biases toward ordinary wear; cracks (09/10) less frequent.
 * Avoids identical textures on immediate neighbors when practical.
 */
export function assignStoneTop(hex: HexCoord, neighbors: HexCoord[]): {
  textureIndex: number
  uvSteps: number
} {
  const uvSteps = hash2(hex.q, hex.r, 11) % 6
  const neighborKeys = new Set(neighbors.map((n) => `${n.q},${n.r}`))

  // Prefer a common tile that differs from already-assigned neighbors.
  // Neighbor assignment is computed independently — use hash preference order.
  const preferRare = hash2(hex.q, hex.r, 3) % 100 < 12
  const pool = preferRare ? [...RARE_IDS, ...COMMON_IDS] : [...COMMON_IDS, ...RARE_IDS]

  // Rank pool by a stable score; skip ids that neighbors would also pick as first choice
  const ranked = [...pool].sort(
    (a, b) => hash2(hex.q, hex.r, a + 100) - hash2(hex.q, hex.r, b + 100),
  )

  for (const id of ranked) {
    let conflict = false
    for (const n of neighbors) {
      if (!neighborKeys.has(`${n.q},${n.r}`)) continue
      // Approximate neighbor's first choice without recursion
      const nPreferRare = hash2(n.q, n.r, 3) % 100 < 12
      const nPool = nPreferRare
        ? [...RARE_IDS, ...COMMON_IDS]
        : [...COMMON_IDS, ...RARE_IDS]
      const nFirst = [...nPool].sort(
        (a, b) => hash2(n.q, n.r, a + 100) - hash2(n.q, n.r, b + 100),
      )[0]
      if (nFirst === id) {
        conflict = true
        break
      }
    }
    if (!conflict) return { textureIndex: id, uvSteps }
  }

  return { textureIndex: ranked[0], uvSteps }
}

export function stoneTopUrl(textureIndex: number): string {
  return `${STONE_TOP_BASE}/${STONE_TOP_FILES[textureIndex]}`
}

/** Extend outward from the approved seven without changing their artwork/rotation. */
export function assignStoneBoard(hexes: HexCoord[]) {
  const assignments = new Map<string, ReturnType<typeof assignStoneTop>>()
  for (const hex of STONE_TEST_CLUSTER) {
    assignments.set(hexKey(hex), assignStoneTop(hex, STONE_TEST_CLUSTER.filter(
      (other) => hexKey(other) !== hexKey(hex),
    )))
  }
  // Canonical ring order keeps the result independent of enumeration order and
  // preserves existing inner rings when a presentation diagnostic uses more cells.
  const ordered = [...hexes].sort((a, b) =>
    hexDistance(a, { q: 0, r: 0 }) - hexDistance(b, { q: 0, r: 0 }) || a.q - b.q || a.r - b.r,
  )
  for (const hex of ordered) {
    if (assignments.has(hexKey(hex))) continue
    const occupied = new Set(hexNeighbors(hex).map((neighbor) => assignments.get(hexKey(neighbor))?.textureIndex))
    const rank = (ids: number[]) => [...ids].sort((a, b) =>
      hash2(hex.q, hex.r, a + 100) - hash2(hex.q, hex.r, b + 100),
    )
    // Rank within each class so conspicuous fractures actually remain uncommon.
    const preferRare = hash2(hex.q, hex.r, 3) % 100 < 12
    const ranked = preferRare
      ? [...rank(RARE_IDS), ...rank(COMMON_IDS)]
      : [...rank(COMMON_IDS), ...rank(RARE_IDS)]
    assignments.set(hexKey(hex), {
      textureIndex: ranked.find((id) => !occupied.has(id))!,
      uvSteps: hash2(hex.q, hex.r, 11) % 6,
    })
  }
  return hexes.map((hex) => ({ hex, ...assignments.get(hexKey(hex))! }))
}
