import { HERO } from './heroLayout'
import { createHalfD8Well, socketRowPitch } from './halfD8Well'
import type { BoardCard, DiceTrack, Frame } from './consoleLayouts'

const MM = HERO.unitsPerMm
const EQUIP = { width: HERO.equipmentMm.width * MM, depth: HERO.equipmentMm.height * MM }
const GLADIATOR = { width: HERO.gladiatorMm.width * MM, depth: HERO.gladiatorMm.height * MM }
export const CONCEPT_C_REACTION = { width: 0.64, depth: 0.64 * 1244 / 984 }
export const CONCEPT_C_WELL = createHalfD8Well()
/** Comfortable gap between socket mouths — corners must not nearly touch. */
const WELL_PITCH = socketRowPitch(CONCEPT_C_WELL, 0.22)
const LABEL_W = 2.2
const SOCKETS_PER_ROW = 8
const LABEL_STRIP = 0.24
const COMPARTMENT_PAD = 0.1

const TRACKS = [
  { id: 'attack', label: 'ATTACK', color: '#1a1c22', ink: '#f4f6fa', die: 'black' as const },
  { id: 'power', label: 'POWER', color: '#8f1f2a', ink: '#fff4f2', die: 'red' as const },
  { id: 'mastery', label: 'MASTERY', color: '#1a6a3d', ink: '#f3fff6', die: 'green' as const },
  { id: 'gladiator', label: 'GLADIATOR DICE', color: '#2a55b0', ink: '#f3f7ff', die: 'blue' as const },
  { id: 'defense', label: 'DEFENSE', color: '#c4ae86', ink: '#2a2418', die: 'wood' as const },
] as const

const REACTIONS = [
  ['dodge-1', 'DODGE I'],
  ['dodge-2', 'DODGE II'],
  ['block', 'BLOCK'],
  ['brace', 'BRACE'],
] as const

export type ConceptCTrack = DiceTrack & { die: (typeof TRACKS)[number]['die'] }

export type ConceptCCompartment = {
  card: BoardCard
  frame: Frame
  labelPad: Frame
}

export type ConceptCBank = {
  track: ConceptCTrack
  frame: Frame
  labelPad: Frame
}

export type ConceptCLayout = {
  width: number
  depth: number
  slab: Frame
  banner: Frame
  cards: BoardCard[]
  panel: Frame
  panelFrame: Frame
  identityFrame: Frame
  equipmentFrame: Frame
  diceColumnFrame: Frame
  reactionBay: Frame
  compartments: ConceptCCompartment[]
  banks: ConceptCBank[]
  tracks: ConceptCTrack[]
  reactions: BoardCard[]
}

function enclose(boxes: Frame[], margin: number): Frame {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
  for (const box of boxes) {
    minX = Math.min(minX, box.x - box.width / 2)
    maxX = Math.max(maxX, box.x + box.width / 2)
    minZ = Math.min(minZ, box.z - box.depth / 2)
    maxZ = Math.max(maxZ, box.z + box.depth / 2)
  }
  return {
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    width: maxX - minX + margin * 2,
    depth: maxZ - minZ + margin * 2,
  }
}

function pocket(card: BoardCard): Frame {
  return {
    x: card.x,
    z: card.z,
    width: card.width + HERO.cardClearance,
    depth: card.depth + HERO.cardClearance,
  }
}

function compartmentFor(card: BoardCard): ConceptCCompartment {
  const pack = pocket(card)
  const labelPad: Frame = {
    x: card.x,
    z: pack.z - pack.depth / 2 - LABEL_STRIP / 2 - 0.04,
    width: Math.min(card.width, pack.width * 0.92),
    depth: LABEL_STRIP,
  }
  const frame = enclose([pack, labelPad], COMPARTMENT_PAD)
  return { card, frame, labelPad }
}

/** Concept C layout with framed banks, card compartments, and comfortable D8 pitch. */
export function createConceptCLayout(): ConceptCLayout {
  const gapX = 0.42
  const gapZ = 0.48
  const pitchX = EQUIP.width + gapX
  const pitchZ = EQUIP.depth + gapZ + LABEL_STRIP + 0.08
  const equipment: BoardCard[] = [
    { id: 'helmet', label: 'HELMET', kind: 'equipment', ...EQUIP, x: 0, z: -pitchZ },
    { id: 'shield', label: 'OFFHAND', kind: 'equipment', ...EQUIP, x: -pitchX, z: 0 },
    { id: 'cuirass', label: 'CUIRASS', kind: 'equipment', ...EQUIP, x: 0, z: 0 },
    { id: 'weapon', label: 'MAIN HAND', kind: 'equipment', ...EQUIP, x: pitchX, z: 0 },
    { id: 'greaves', label: 'GREAVES', kind: 'equipment', ...EQUIP, x: 0, z: pitchZ },
  ]
  const off = equipment.find(c => c.id === 'shield')!
  const helmet = equipment.find(c => c.id === 'helmet')!
  const weapon = equipment.find(c => c.id === 'weapon')!
  const greaves = equipment.find(c => c.id === 'greaves')!

  const glad: BoardCard = {
    id: 'gladiator',
    label: 'GLADIATOR',
    kind: 'gladiator',
    ...GLADIATOR,
    x: off.x - off.width / 2 - 0.46 - GLADIATOR.width / 2,
    z: helmet.z - helmet.depth / 2 + GLADIATOR.depth / 2,
  }

  const panelTop = glad.z + glad.depth / 2 + 0.28
  const panelBottom = greaves.z + greaves.depth / 2
  const panel: Frame = {
    x: glad.x,
    z: (panelTop + panelBottom) / 2,
    width: glad.width + 0.08,
    depth: Math.max(2.15, panelBottom - panelTop),
  }
  const panelFrame = enclose([panel], 0.12)

  const rowPitch = Math.max(CONCEPT_C_WELL.openingDepth + 0.42, 0.86)
  const diceLeft = weapon.x + weapon.width / 2 + 0.42
  const wellsLeft = diceLeft + LABEL_W + 0.2 + CONCEPT_C_WELL.openingWidth / 2
  const tracks: ConceptCTrack[] = TRACKS.map((track, index) => {
    const z = helmet.z + index * rowPitch
    return {
      id: track.id,
      label: track.label,
      color: track.color,
      ink: track.ink,
      die: track.die,
      labelBox: { x: diceLeft + LABEL_W / 2, z, width: LABEL_W, depth: 0.44 },
      wells: Array.from({ length: SOCKETS_PER_ROW }, (_, i) => ({
        x: wellsLeft + i * WELL_PITCH,
        z,
      })),
    }
  })

  const banks: ConceptCBank[] = tracks.map(track => {
    const wellBoxes = track.wells.map(well => ({
      x: well.x,
      z: well.z,
      width: CONCEPT_C_WELL.openingWidth,
      depth: CONCEPT_C_WELL.openingDepth,
    }))
    const labelPad = track.labelBox
    const frame = enclose([labelPad, ...wellBoxes], 0.16)
    return { track, frame, labelPad }
  })

  const diceCenter = tracks[0].wells[0].x + ((SOCKETS_PER_ROW - 1) * WELL_PITCH) / 2
  const diceBottom = tracks[tracks.length - 1].wells[0].z + CONCEPT_C_WELL.openingDepth / 2
  const reactionPitch = CONCEPT_C_REACTION.width + 0.14
  const reactions: BoardCard[] = REACTIONS.map(([id, label], index) => ({
    id,
    label,
    kind: 'reaction' as const,
    ...CONCEPT_C_REACTION,
    x: diceCenter + (index - 1.5) * reactionPitch,
    z: diceBottom + 0.26 + CONCEPT_C_REACTION.depth / 2,
  }))
  const reactionBay = enclose(reactions.map(pocket), 0.14)

  const cards = [...equipment, glad]
  const compartments = [
    ...equipment.map(compartmentFor),
    compartmentFor(glad),
  ]

  const identityFrame = enclose([
    compartments.find(c => c.card.id === 'gladiator')!.frame,
    panelFrame,
  ], 0.12)
  const equipmentFrame = enclose(compartments.filter(c => c.card.kind === 'equipment').map(c => c.frame), 0.16)
  const diceColumnFrame = enclose([...banks.map(b => b.frame), reactionBay], 0.14)

  const content: Frame[] = [identityFrame, equipmentFrame, diceColumnFrame, ...banks.map(b => b.frame), reactionBay, panelFrame]
  const slab = enclose(content, 0.28)
  const bannerDepth = 0.5
  const banner: Frame = {
    x: slab.x,
    z: slab.z - slab.depth / 2 + bannerDepth / 2 + 0.08,
    width: slab.width - 0.32,
    depth: bannerDepth,
  }
  const topNeeded = banner.z - banner.depth / 2 - 0.1
  const grow = Math.max(0, slab.z - slab.depth / 2 - topNeeded)
  slab.z -= grow / 2
  slab.depth += grow

  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (const box of [slab, banner]) {
    left = Math.min(left, box.x - box.width / 2)
    right = Math.max(right, box.x + box.width / 2)
    top = Math.min(top, box.z - box.depth / 2)
    bottom = Math.max(bottom, box.z + box.depth / 2)
  }

  return {
    width: right - left,
    depth: bottom - top,
    slab,
    banner,
    cards,
    panel,
    panelFrame,
    identityFrame,
    equipmentFrame,
    diceColumnFrame,
    reactionBay,
    compartments,
    banks,
    tracks,
    reactions,
  }
}

export function conceptCWarnings(layout: ConceptCLayout): string[] {
  const parts: (Frame & { name: string })[] = [
    ...layout.compartments.map(c => ({ ...c.frame, name: `${c.card.label} BAY` })),
    { ...layout.panelFrame, name: 'STAT PANEL' },
    { ...layout.reactionBay, name: 'REACTIONS' },
    ...layout.banks.map(b => ({ ...b.frame, name: `${b.track.label} BANK` })),
    ...layout.tracks.flatMap(track => track.wells.map((well, i) => ({
      name: `${track.label} ${i + 1}`,
      x: well.x,
      z: well.z,
      width: CONCEPT_C_WELL.openingWidth,
      depth: CONCEPT_C_WELL.openingDepth,
    }))),
  ]
  const warnings: string[] = []
  for (const part of parts) {
    const hosted = Math.abs(part.x - layout.slab.x) + part.width / 2 <= layout.slab.width / 2 - 0.1
      && Math.abs(part.z - layout.slab.z) + part.depth / 2 <= layout.slab.depth / 2 - 0.1
    if (!hosted) warnings.push(`${part.name} extends beyond the tablet`)
  }
  for (let i = 0; i < layout.banks.length; i++) {
    for (let j = i + 1; j < layout.banks.length; j++) {
      const a = layout.banks[i].frame, b = layout.banks[j].frame
      const overlap = Math.abs(a.x - b.x) < (a.width + b.width) / 2 - 0.02
        && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 - 0.02
      if (overlap) warnings.push(`${layout.banks[i].track.label} overlaps ${layout.banks[j].track.label}`)
    }
  }
  for (const track of layout.tracks) {
    if (track.wells.length !== SOCKETS_PER_ROW) warnings.push(`${track.label} must hold ${SOCKETS_PER_ROW} sockets`)
    const pitch = track.wells[1].x - track.wells[0].x
    if (pitch < CONCEPT_C_WELL.openingWidth + 0.1) warnings.push(`${track.label} sockets are too tight`)
  }
  return warnings
}

export const conceptCSocketPitch = WELL_PITCH
