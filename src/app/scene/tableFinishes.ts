/**
 * Photographed table colors. The slab stays one flat matte plane;
 * a finish only changes the color photo and how large it repeats.
 */

export type TableFinishId = 'espresso' | 'walnut' | 'leather' | 'velvet' | 'slate'

export type TableFinish = {
  id: TableFinishId
  label: string
  name: string
  swatch: string
  /** Meters covered by one repeat of the photograph. */
  period: number
  /** Recorded with the scan. Not applied — a normal map bows the flat top. */
  normalScale: number
  /** Flat color shown until the photograph arrives. */
  fallback: string
  maps: readonly [string, string, string]
}

export const TABLE_FINISHES: readonly TableFinish[] = [
  {
    id: 'espresso',
    label: 'Espresso',
    name: 'Espresso walnut',
    swatch: '#6a3a28',
    period: 0.8,
    normalScale: 0.22,
    fallback: '#3a2418',
    maps: [
      '/models/arena/table/dark-wood-diff.jpg',
      '/models/arena/table/dark-wood-normal.jpg',
      '/models/arena/table/dark-wood-rough.jpg',
    ],
  },
  {
    id: 'walnut',
    label: 'Walnut',
    name: 'Fine walnut',
    swatch: '#a67c52',
    period: 0.7,
    normalScale: 0.15,
    fallback: '#8a6848',
    maps: [
      '/models/arena/table/walnut-diff.jpg',
      '/models/arena/table/walnut-normal.jpg',
      '/models/arena/table/walnut-rough.jpg',
    ],
  },
  {
    id: 'leather',
    label: 'Leather',
    name: 'Pebbled leather',
    swatch: '#6b4428',
    period: 0.45,
    normalScale: 0.12,
    fallback: '#5c3c28',
    maps: [
      '/models/arena/table/leather-diff.jpg',
      '/models/arena/table/leather-normal.jpg',
      '/models/arena/table/leather-rough.jpg',
    ],
  },
  {
    id: 'velvet',
    label: 'Velvet',
    name: 'Crimson velvet',
    swatch: '#8d3044',
    period: 0.5,
    normalScale: 0.08,
    fallback: '#7a2840',
    maps: [
      '/models/arena/table/velvet-diff.jpg',
      '/models/arena/table/velvet-normal.jpg',
      '/models/arena/table/velvet-rough.jpg',
    ],
  },
  {
    id: 'slate',
    label: 'Slate',
    name: 'Slate stone',
    swatch: '#6a7278',
    period: 2.2,
    normalScale: 0.16,
    fallback: '#5a6268',
    maps: [
      '/models/arena/table/slate-diff.jpg',
      '/models/arena/table/slate-normal.jpg',
      '/models/arena/table/slate-rough.jpg',
    ],
  },
]

const IDS = new Set<string>(TABLE_FINISHES.map((finish) => finish.id))

export function isTableFinishId(value: string): value is TableFinishId {
  return IDS.has(value)
}

export function tableFinishById(id: TableFinishId): TableFinish {
  return TABLE_FINISHES.find((finish) => finish.id === id) ?? TABLE_FINISHES[0]
}
