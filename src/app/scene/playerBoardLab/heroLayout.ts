import type { BoardLayout, Progression, Rect, Settings, Slot, Track } from './layout'

/** Physical card convention for this isolated study; the live-table scale is unchanged. */
export const HERO = {
  equipmentMm: { width: 41, height: 41 * 1470 / 1070 },
  gladiatorMm: { width: 63, height: 88 },
  unitsPerMm: 1.2 / 41,
  cardClearance: 0.06,
  topY: 0.31,
  trayFloorY: 0.205,
  cardFloorY: 0.25,
  diceDiameter: 0.36,
  dicePitch: 0.40,
  cubeEdge: 0.115 * 1.65,
  cubePitch: 0.49,
  diceCapacity: 10,
  resourceCapacity: 10,
} as const

export function createHeroLayout(s: Pick<Settings, 'width' | 'depth'>): BoardLayout {
  const w = HERO.equipmentMm.width * HERO.unitsPerMm, h = HERO.equipmentMm.height * HERO.unitsPerMm
  const x = -0.9, z = 0.35, dx = 1.48, dz = 2.26
  const cards: Slot[] = [
    { id: 'helmet', label: 'HELMET', x, z: z - dz, width: w, depth: h },
    { id: 'shield', label: 'OFFHAND', x: x - dx, z, width: w, depth: h },
    { id: 'cuirass', label: 'CUIRASS', x, z, width: w, depth: h },
    { id: 'weapon', label: 'MAIN HAND', x: x + dx, z, width: w, depth: h },
    { id: 'greaves', label: 'GREAVES', x, z: z + dz, width: w, depth: h },
    { id: 'gladiator', label: 'GLADIATOR', x: -4.65, z: -1.35,
      width: HERO.gladiatorMm.width * HERO.unitsPerMm, depth: HERO.gladiatorMm.height * HERO.unitsPerMm },
  ]
  const tracks: Track[] = ['Attack', 'Power', 'Mastery', 'Gladiator', 'Defense'].map((label, index) => ({
    id: label.toLowerCase(), label: label === 'Gladiator' ? 'GLADIATOR DICE' : label.toUpperCase(), x: 3.75, z: -2.80 + index * 1.12,
    width: 4.2, depth: 0.60, count: HERO.diceCapacity, kind: 'dice',
  }))
  tracks.push(
    { id: 'stamina', label: 'STAMINA', x: -4.65, z: 1.15, width: 2.55, depth: 0.90, count: HERO.resourceCapacity, kind: 'stamina' },
    { id: 'focus', label: 'FOCUS', x: -4.65, z: 2.65, width: 2.55, depth: 0.90, count: HERO.resourceCapacity, kind: 'focus' },
  )
  return { cards, tracks, slabs: [{ x: 0, z: 0, width: s.width, depth: s.depth }],
    reactions: { x: 3.75, z: 3.02, width: 4.2, depth: 0.90 }, titleZ: -3.78 }
}

export function reactionSlots(rect: Rect): Slot[] {
  return Array.from({ length: 4 }, (_, i) => ({ id: 'reaction', label: '',
    x: rect.x + (i - 1.5) * 0.94, z: rect.z, width: 0.64, depth: 0.64 * 1244 / 984 }))
}

export function diePositions(track: Rect): { x: number; z: number }[] {
  return Array.from({ length: HERO.diceCapacity }, (_, i) => ({ x: track.x + (i - 4.5) * HERO.dicePitch, z: track.z }))
}

export function cubePositions(track: Rect): { x: number; z: number }[] {
  return Array.from({ length: HERO.resourceCapacity }, (_, i) => ({
    x: track.x + (i % 5 - 2) * HERO.cubePitch, z: track.z + (Math.floor(i / 5) - 0.5) * 0.43,
  }))
}

export function shownCount(track: Track, stage: Progression): number {
  if (stage === 'full') return track.count
  if (stage === 'developed') return track.kind === 'dice' ? 8 : 10
  return track.id === 'attack' || track.kind !== 'dice' ? 6 : 3
}

/** Include the engraved label and bronze lip, not just the nominal card rectangle. */
export function heroOccupiedRects(layout: BoardLayout): (Rect & { name: string })[] {
  return [
    ...layout.cards.map(c => ({ ...c, name: c.label, width: c.width + 0.27, depth: c.depth + 0.52, z: c.z - 0.13 })),
    ...layout.tracks.map(t => ({ ...t, name: t.label, width: t.width + 0.21, depth: t.depth + 0.46, z: t.z - 0.13 })),
    { ...layout.reactions, name: 'REACTIONS', depth: layout.reactions.depth + 0.58, z: layout.reactions.z - 0.17 },
  ]
}

