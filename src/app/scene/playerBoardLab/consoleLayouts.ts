import { HERO } from './heroLayout'
import { createHalfD8Well } from './halfD8Well'

const MM = HERO.unitsPerMm
const EQUIP = { width: HERO.equipmentMm.width * MM, depth: HERO.equipmentMm.height * MM }
const GLADIATOR = { width: HERO.gladiatorMm.width * MM, depth: HERO.gladiatorMm.height * MM }
/** Same footprint as the reaction cards on the current hero board. */
export const REACTION_CARD = { width: 0.64, depth: 0.64 * 1244 / 984 }
const WELL = createHalfD8Well()
const WELL_PITCH = WELL.openingWidth + 0.06
const LABEL_W = 1.9

export type ConsoleId = 'iron' | 'bronze' | 'open' | 'split'
export const CONSOLES = {
  iron: {
    name: 'Iron console',
    subtitle: 'Closest to the reference',
    description: 'Dark iron and a blue rim. Gladiator and vitals on the left, equipment in the body, dice rows on the right, reactions in a bay underneath.',
  },
  bronze: {
    name: 'Bronze plate',
    subtitle: 'Same bones, warmer metal',
    description: 'The same zones in aged bronze. Every dice row holds ten cups, and the reaction cards sit in one strip.',
  },
  open: {
    name: 'Open hands',
    subtitle: 'Room to pick up cards',
    description: 'Wider gutters around every equipment card, six cups per row, and the reactions in a footer along the bottom.',
  },
  split: {
    name: 'Twin tablets',
    subtitle: 'Identity beside combat',
    description: 'A shared header over two tablets. Gladiator and equipment on the left, dice and reactions on the right.',
  },
} as const

export type BoardCard = {
  id: string
  label: string
  x: number
  z: number
  width: number
  depth: number
  kind: 'equipment' | 'gladiator' | 'reaction'
}
export type Frame = { x: number; z: number; width: number; depth: number }
export type DiceTrack = { id: string; label: string; color: string; ink: string; labelBox: Frame; wells: { x: number; z: number }[] }
export type Vital = Frame & {
  id: 'health' | 'stamina' | 'focus'
  label: string
  value: string
  count: number
  filled: number
  color: string
}
export type ConsoleLayout = {
  id: ConsoleId
  finish: ConsoleId
  width: number
  depth: number
  slabs: Frame[]
  banner: Frame
  cards: BoardCard[]
  tracks: DiceTrack[]
  reactions: BoardCard[]
  vitals: Vital[]
  frames: Frame[]
}

const TRACKS = [
  { id: 'attack', label: 'ATTACK', color: '#23262e', ink: '#f4f6fa' },
  { id: 'power', label: 'POWER', color: '#a32632', ink: '#fff4f2' },
  { id: 'mastery', label: 'MASTERY', color: '#1e7a46', ink: '#f3fff6' },
  { id: 'gladiator', label: 'GLADIATOR DICE', color: '#2a5fbe', ink: '#f3f7ff' },
  { id: 'defense', label: 'DEFENSE', color: '#e4d3ae', ink: '#2a2418' },
] as const
const REACTION_NAMES = [['dodge-1', 'DODGE I'], ['dodge-2', 'DODGE II'], ['block', 'BLOCK'], ['brace', 'BRACE']] as const

type Box = Frame & { name: string }
function move<T extends { x: number; z: number }>(nodes: T[], dx: number, dz: number) {
  for (const node of nodes) { node.x += dx; node.z += dz }
}
function enclose(boxes: Frame[], margin: number): Frame {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
  for (const box of boxes) {
    minX = Math.min(minX, box.x - box.width / 2); maxX = Math.max(maxX, box.x + box.width / 2)
    minZ = Math.min(minZ, box.z - box.depth / 2); maxZ = Math.max(maxZ, box.z + box.depth / 2)
  }
  return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, width: maxX - minX + margin * 2, depth: maxZ - minZ + margin * 2 }
}

function equipment(gapX: number, gapZ: number): BoardCard[] {
  const pitchX = EQUIP.width + gapX, pitchZ = EQUIP.depth + gapZ
  const specs = [
    ['helmet', 'HELMET', 0, -pitchZ], ['shield', 'OFFHAND', -pitchX, 0], ['cuirass', 'CUIRASS', 0, 0],
    ['weapon', 'MAIN HAND', pitchX, 0], ['greaves', 'GREAVES', 0, pitchZ],
  ] as const
  return specs.map(([id, label, x, z]) => ({ id, label, x, z, ...EQUIP, kind: 'equipment' }))
}
function gladiatorBeside(cards: BoardCard[], gap: number): BoardCard {
  const off = cards.find(card => card.id === 'shield')!
  const helmet = cards.find(card => card.id === 'helmet')!
  return {
    id: 'gladiator', label: 'GLADIATOR', kind: 'gladiator', ...GLADIATOR,
    x: off.x - off.width / 2 - gap - GLADIATOR.width / 2,
    z: helmet.z - helmet.depth / 2 + GLADIATOR.depth / 2,
  }
}
function vitalsUnder(glad: BoardCard, gap = 0.16): Vital[] {
  const rows: Omit<Vital, 'x' | 'z'>[] = [
    { id: 'health', label: 'HEALTH', value: '6 / 6', width: glad.width, depth: 0.42, count: 0, filled: 6, color: '#c4372e' },
    { id: 'stamina', label: 'STAMINA', value: '4 / 6', width: glad.width, depth: 0.46, count: 6, filled: 4, color: '#e2b227' },
    { id: 'focus', label: 'FOCUS', value: '3 / 8', width: glad.width, depth: 0.46, count: 8, filled: 3, color: '#8a46d8' },
  ]
  let cursor = glad.z + glad.depth / 2 + gap
  return rows.map(row => {
    const vital = { ...row, x: glad.x, z: cursor + row.depth / 2 }
    cursor += row.depth + 0.1
    return vital
  })
}
function diceRows(count: number, left: number, topZ: number, rowPitch: number): DiceTrack[] {
  const wellsLeft = left + LABEL_W + 0.14 + WELL.openingWidth / 2
  return TRACKS.map((track, index) => {
    const z = topZ + index * rowPitch
    return {
      ...track,
      labelBox: { x: left + LABEL_W / 2, z, width: LABEL_W, depth: 0.32 },
      wells: Array.from({ length: count }, (_, i) => ({ x: wellsLeft + i * WELL_PITCH, z })),
    }
  })
}
function reactionGrid(centerX: number, topZ: number, columns: number): BoardCard[] {
  const pitchX = REACTION_CARD.width + 0.12, pitchZ = REACTION_CARD.depth + 0.14
  return REACTION_NAMES.map(([id, label], index) => ({
    id, label, ...REACTION_CARD, kind: 'reaction' as const,
    x: centerX + (index % columns - (Math.min(columns, REACTION_NAMES.length) - 1) / 2) * pitchX,
    z: topZ + REACTION_CARD.depth / 2 + Math.floor(index / columns) * pitchZ,
  }))
}
function pocket(card: BoardCard): Box {
  return { name: card.label, x: card.x, z: card.z, width: card.width + HERO.cardClearance, depth: card.depth + HERO.cardClearance }
}
function trackBoxes(tracks: DiceTrack[]): Box[] {
  return tracks.flatMap(track => [
    { name: track.label, ...track.labelBox },
    ...track.wells.map(well => ({ name: track.label, ...well, width: WELL.openingWidth, depth: WELL.openingDepth })),
  ])
}
function equipmentLabels(cards: BoardCard[]): Box[] {
  return cards.filter(card => card.kind === 'equipment').map(card => ({
    name: `${card.label} LABEL`, x: card.x,
    z: card.z - (card.depth + HERO.cardClearance) / 2 - 0.12,
    width: card.width, depth: 0.18,
  }))
}

function growTop(slab: Frame, extra: number) {
  slab.z -= extra / 2
  slab.depth += extra
}

function finish(id: ConsoleId, slabs: Frame[], cards: BoardCard[], tracks: DiceTrack[], reactions: BoardCard[], vitals: Vital[], frames: Frame[]): ConsoleLayout {
  for (const slab of slabs) growTop(slab, 0.78)
  const bannerDepth = 0.56
  let minX = Infinity, maxX = -Infinity, minZ = Infinity
  for (const slab of slabs) {
    minX = Math.min(minX, slab.x - slab.width / 2); maxX = Math.max(maxX, slab.x + slab.width / 2)
    minZ = Math.min(minZ, slab.z - slab.depth / 2)
  }
  const banner: Frame = { x: (minX + maxX) / 2, z: minZ + bannerDepth / 2 + 0.1, width: Math.max(0.2, maxX - minX - 0.28), depth: bannerDepth }
  const layout: ConsoleLayout = { id, finish: id, width: 0, depth: 0, slabs, banner, cards, tracks, reactions, vitals, frames }
  const nodes: { x: number; z: number }[] = [banner, ...slabs, ...cards, ...reactions, ...vitals, ...frames]
  for (const track of tracks) nodes.push(track.labelBox, ...track.wells)
  const widthSum = slabs.reduce((sum, slab) => sum + slab.width, 0)
  move(nodes, -slabs.reduce((sum, slab) => sum + slab.x * slab.width, 0) / widthSum, -slabs.reduce((sum, slab) => sum + slab.z * slab.depth, 0) / widthSum)
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (const slab of [...slabs, banner]) {
    left = Math.min(left, slab.x - slab.width / 2); right = Math.max(right, slab.x + slab.width / 2)
    top = Math.min(top, slab.z - slab.depth / 2); bottom = Math.max(bottom, slab.z + slab.depth / 2)
  }
  layout.width = right - left
  layout.depth = bottom - top
  return layout
}

function buildJoined(id: Exclude<ConsoleId, 'split'>): ConsoleLayout {
  // Standard 16 mm D8 cups need more room than the old board tokens.
  const count = id === 'open' ? 5 : id === 'bronze' ? 8 : 6
  const cards = equipment(id === 'open' ? 0.62 : id === 'bronze' ? 0.4 : 0.36, id === 'open' ? 0.72 : 0.5)
  const glad = gladiatorBeside(cards, id === 'open' ? 0.55 : 0.4)
  cards.push(glad)
  const vitals = vitalsUnder(glad, id === 'open' ? 0.22 : 0.16)
  const helmet = cards.find(card => card.id === 'helmet')!
  const weapon = cards.find(card => card.id === 'weapon')!
  const greaves = cards.find(card => card.id === 'greaves')!
  const rowPitch = Math.max(id === 'open' ? 0.72 : 0.64, WELL.openingDepth + 0.16)
  const tracks = diceRows(count, weapon.x + weapon.width / 2 + 0.28, helmet.z, rowPitch)
  const diceCenter = tracks[0].wells[0].x + ((count - 1) * WELL_PITCH) / 2
  const diceBottom = tracks[tracks.length - 1].wells[0].z + WELL.openingDepth / 2
  const reactions = id === 'iron'
    ? reactionGrid(diceCenter, diceBottom + 0.34, 2)
    : id === 'open'
      ? reactionGrid((glad.x + greaves.x) / 2, Math.max(greaves.z + greaves.depth / 2, vitals[vitals.length - 1].z + vitals[vitals.length - 1].depth / 2) + 0.32, 4)
      : reactionGrid(diceCenter, diceBottom + 0.36, 4)
  const content: Frame[] = [...cards.map(pocket), ...reactions.map(pocket), ...vitals, ...trackBoxes(tracks), ...equipmentLabels(cards)]
  const slab = enclose(content, 0.42)
  return finish(id, [slab], cards, tracks, reactions, vitals, [
    enclose(cards.filter(card => card.kind === 'equipment'), 0.2),
    enclose(trackBoxes(tracks), 0.1),
    enclose(reactions.map(pocket), 0.12),
  ])
}

function buildSplit(): ConsoleLayout {
  const cards = equipment(0.38, 0.5)
  const glad = gladiatorBeside(cards, 0.42)
  cards.push(glad)
  const vitals = vitalsUnder(glad)
  const left = enclose([...cards.map(pocket), ...vitals, ...equipmentLabels(cards)], 0.4)
  const tracks = diceRows(6, 0.2, -1.5, Math.max(0.72, WELL.openingDepth + 0.18))
  const diceBottom = tracks[tracks.length - 1].wells[0].z + WELL.openingDepth / 2
  const reactions = reactionGrid(tracks[0].wells[3].x + WELL_PITCH / 2, diceBottom + 0.34, 4)
  const rightContent: Frame[] = [...trackBoxes(tracks), ...reactions.map(pocket)]
  const right = enclose(rightContent, 0.4)
  const shift = left.x + left.width / 2 + 0.36 + right.width / 2 - right.x
  const drop = left.z - right.z
  move([right, ...reactions, ...tracks.flatMap(track => [track.labelBox, ...track.wells])], shift, drop)
  const top = Math.min(left.z - left.depth / 2, right.z - right.depth / 2)
  const bottom = Math.max(left.z + left.depth / 2, right.z + right.depth / 2)
  for (const slab of [left, right]) {
    slab.depth = bottom - top
    slab.z = (top + bottom) / 2
  }
  return finish('split', [left, right], cards, tracks, reactions, vitals, [
    enclose(cards.filter(card => card.kind === 'equipment'), 0.18),
    enclose(trackBoxes(tracks), 0.1),
  ])
}

export function createConsoleLayout(id: ConsoleId): ConsoleLayout {
  return id === 'split' ? buildSplit() : buildJoined(id)
}

export function consoleWarnings(layout: ConsoleLayout): string[] {
  const parts: Box[] = [
    ...layout.cards.map(pocket),
    ...layout.reactions.map(pocket),
    ...layout.vitals.map(vital => ({ name: vital.label, ...vital })),
    ...equipmentLabels(layout.cards),
    ...trackBoxes(layout.tracks),
  ]
  const warnings: string[] = []
  for (const part of parts) {
    const hosted = layout.slabs.some(slab => Math.abs(part.x - slab.x) + part.width / 2 <= slab.width / 2 - 0.16
      && Math.abs(part.z - slab.z) + part.depth / 2 <= slab.depth / 2 - 0.16)
    if (!hosted) warnings.push(`${part.name} extends beyond the tablet`)
  }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j]
    const overlap = Math.abs(a.x - b.x) < (a.width + b.width) / 2 - 0.004 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 - 0.004
    if (overlap) warnings.push(`${a.name} overlaps ${b.name}`)
  }
  for (let i = 0; i < layout.slabs.length; i++) for (const other of layout.slabs.slice(i + 1)) {
    const a = layout.slabs[i]
    if (Math.abs(a.x - other.x) < (a.width + other.width) / 2 && Math.abs(a.z - other.z) < (a.depth + other.depth) / 2) warnings.push('tablets overlap')
  }
  return warnings
}

export const consoleWell = WELL
