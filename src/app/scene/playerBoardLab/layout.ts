import { TRAINING_CHOICES, characterSheet } from './characterSheet'
import type { MatAccent } from '../characterMatMaterial'
import { createHeroLayout, HERO } from './heroLayout'
import { FOCUS_CONFIG } from '../../../data/focus'

export type WeaponId = 'gladius' | 'axe' | 'mace' | 'dagger' | 'greatsword' | 'war-hammer' | 'spear' | 'trident'
export type Progression = 'starting' | 'developed' | 'full'

export const PRESETS = {
  hero: { name: 'Ornate classic', subtitle: 'Approved Roman player board', description: 'Approved antique-gold carving, aged parchment and burgundy recesses. Fitted card slots and ten spaces in every dice and resource tray.', width: 12.6, depth: 8.2 },
  imperial: { name: 'Imperial', subtitle: 'Three clear zones', description: 'Identity and resources on the left, equipment at the center, dice and reactions on the right.', width: 13.8, depth: 9.2 },
  duelist: { name: 'Duelist', subtitle: 'A compact two-column board', description: 'A full-height equipment silhouette beside a compact identity and dice column. Resources sit within easy reach.', width: 11.8, depth: 10.6 },
  triptych: { name: 'Triptych', subtitle: 'Separate tabletop wings', description: 'An equipment tablet between independent identity and combat wings. More breathing room for hands and cards.', width: 15.2, depth: 9.4 },
} as const
export type LayoutId = keyof typeof PRESETS
export type CardId = 'helmet' | 'shield' | 'cuirass' | 'weapon' | 'greaves' | 'gladiator' | 'reaction'
export const EQUIPMENT = ['helmet', 'shield', 'cuirass', 'weapon', 'greaves'] as const
export type Settings = {
  width: number; depth: number; cardWidth: number; cardRatio: number; spacing: number
  elevation: number; azimuth: number; distance: number; targetX: number; targetZ: number
  training: string[]; staminaSpent: number; focusAvailable: number;
  gladiator: string; reactionSet: 'defensive' | 'advanced'; blueDie: 'endurance' | 'concentration' | 'adrenaline' | 'brawling';
  theme: MatAccent; populated: boolean; weapon: WeaponId; offhand: WeaponId | 'shield' | ''; progression: Progression
}
export function defaults(id: LayoutId): Settings {
  return { width: PRESETS[id].width, depth: PRESETS[id].depth, cardWidth: 1.2, cardRatio: 1.5,
    spacing: 0.18, elevation: id === 'hero' ? 58 : 64, azimuth: 0, distance: id === 'imperial' ? 18 : 20,
    targetX: 0, targetZ: 0, training: [], staminaSpent: 0, focusAvailable: FOCUS_CONFIG.matchStart, gladiator: 'varro', reactionSet: 'defensive', blueDie: 'endurance', theme: 'red', populated: true, weapon: 'gladius', offhand: 'dagger', progression: 'starting',
    ...(id === 'hero' ? { cardRatio: HERO.equipmentMm.height / HERO.equipmentMm.width } : {}) }
}
export const LIMITS = {
  width: [9, 18, 0.1], depth: [7, 13, 0.1], cardWidth: [0.75, 1.5, 0.05], cardRatio: [1.3, 1.8, 0.05], spacing: [0.08, 0.6, 0.02],
  elevation: [25, 89, 1], azimuth: [-180, 180, 1], distance: [7, 30, 0.1], targetX: [-6, 6, 0.1], targetZ: [-6, 6, 0.1],
} as const
export type NumericSetting = keyof typeof LIMITS
export function sanitizeSettings(id: LayoutId, input: unknown): Settings {
  const settings = defaults(id)
  if (!input || typeof input !== 'object') return settings
  const data = input as Record<string, unknown>
  for (const key of Object.keys(LIMITS) as NumericSetting[]) {
    const value = data[key]
    if (typeof value === 'number' && Number.isFinite(value)) settings[key] = Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], value))
  }
  if (['red', 'blue', 'green', 'yellow'].includes(String(data.theme))) settings.theme = data.theme as MatAccent
  if (typeof data.populated === 'boolean') settings.populated = data.populated
  const weapons: WeaponId[] = ['gladius', 'axe', 'mace', 'dagger', 'greatsword', 'war-hammer', 'spear', 'trident']
  if (weapons.includes(data.weapon as WeaponId)) settings.weapon = data.weapon as WeaponId
  if (data.offhand === '' || data.offhand === 'shield' || weapons.includes(data.offhand as WeaponId)) settings.offhand = data.offhand as Settings['offhand']
  if (['starting', 'developed', 'full'].includes(String(data.progression))) settings.progression = data.progression as Progression
  if (['varro','felix','decimus','titus','cassius','livia','brutus','talon'].includes(String(data.gladiator))) settings.gladiator = String(data.gladiator)
  if (data.reactionSet === 'advanced') settings.reactionSet = 'advanced'
  if (['endurance','concentration','adrenaline','brawling'].includes(String(data.blueDie))) settings.blueDie = data.blueDie as Settings['blueDie']
  const training = data.training
  if (Array.isArray(training)) settings.training = TRAINING_CHOICES.filter(c => training.includes(c.id)).map(c => c.id)
  if (typeof data.staminaSpent === 'number' && Number.isFinite(data.staminaSpent)) settings.staminaSpent = Math.max(0, Math.min(characterSheet(settings).stamina.max, Math.floor(data.staminaSpent)))
  if (typeof data.focusAvailable === 'number' && Number.isFinite(data.focusAvailable)) settings.focusAvailable = Math.max(0, Math.min(FOCUS_CONFIG.maximum, Math.floor(data.focusAvailable)))
  if (id === 'hero') {
    settings.width = PRESETS.hero.width; settings.depth = PRESETS.hero.depth
    settings.cardWidth = 1.2; settings.cardRatio = HERO.equipmentMm.height / HERO.equipmentMm.width; settings.spacing = 0.18
  }
  return settings
}
export type Rect = { x: number; z: number; width: number; depth: number }
export type Slot = Rect & { id: CardId; label: string }
export type Track = Rect & { id: string; label: string; count: number; kind: 'dice' | 'stamina' | 'focus' }
export type BoardLayout = { slabs: Rect[]; cards: Slot[]; tracks: Track[]; reactions: Rect; titleZ: number }

export function createLayout(id: LayoutId, s: Settings): BoardLayout {
  if (id === 'hero') return createHeroLayout(s)
  const sx = s.width / PRESETS[id].width, sz = s.depth / PRESETS[id].depth
  const point = (x: number, z: number) => ({ x: x * sx, z: z * sz })
  const cw = s.cardWidth, ch = cw * s.cardRatio
  const pitchX = cw + 0.28 + s.spacing, pitchZ = ch + 0.38 + s.spacing
  const body = point(id === 'duelist' ? -2.65 : id === 'imperial' ? -0.5 : 0, id === 'duelist' ? -0.65 : -0.05)
  const locations = { helmet: [0, -1], shield: [-1, 0], cuirass: [0, 0], weapon: [1, 0], greaves: [0, 1] } as const
  const cards: Slot[] = EQUIPMENT.map(key => ({ id: key, label: key.toUpperCase(), x: body.x + locations[key][0] * pitchX,
    z: body.z + locations[key][1] * pitchZ, width: cw, depth: ch }))
  const portrait = id === 'duelist' ? point(2.8, -3) : point(id === 'triptych' ? -5.45 : -4.9, -1.8)
  cards.push({ id: 'gladiator', label: 'GLADIATOR', ...portrait, width: cw * 1.35, depth: ch * 1.35 })
  const diceX = id === 'duelist' ? 2.8 : id === 'triptych' ? 5.4 : 4.1
  const diceStart = id === 'duelist' ? -1 : -2.45
  const tracks: Track[] = ['Attack', 'Power', 'Mastery', 'Gladiator', 'Defense'].map((label, index) => ({
    id: label.toLowerCase(), label: label.toUpperCase(), ...point(diceX, diceStart + index * 0.94), width: (id === 'duelist' ? 4.1 : 3.2) * sx,
    depth: 0.73, count: label === 'Gladiator' ? 6 : 7, kind: 'dice',
  }))
  const resourcesX = id === 'duelist' ? -2.65 : id === 'triptych' ? -5.45 : -4.9
  tracks.push({ id: 'stamina', label: 'STAMINA', ...point(resourcesX, id === 'duelist' ? 3.2 : 1), width: (id === 'duelist' ? 4.2 : 2.8) * sx, depth: 0.74, count: 6, kind: 'stamina' })
  tracks.push({ id: 'focus', label: 'FOCUS', ...point(resourcesX, id === 'duelist' ? 4.2 : 2.1), width: (id === 'duelist' ? 4.2 : 2.8) * sx, depth: 0.74, count: 6, kind: 'focus' })
  const reactions = { ...point(diceX, id === 'duelist' ? 4 : 3.12), width: (id === 'duelist' ? 4.1 : 3.2) * sx, depth: 1.35 }
  const slabs = id === 'triptych'
    ? [{ x: 0, z: 0, width: s.width * 0.37, depth: s.depth },
      { x: -s.width * 0.355, z: 0, width: s.width * 0.27, depth: s.depth },
      { x: s.width * 0.355, z: 0, width: s.width * 0.27, depth: s.depth }]
    : [{ x: 0, z: 0, width: s.width, depth: s.depth }]
  return { slabs, cards, tracks, reactions, titleZ: -s.depth / 2 + 0.56 }
}

/** A live layout diagnostic, not a rule or a collision system. */
export function layoutWarnings(layout: BoardLayout): string[] {
  const parts = [...layout.cards.map(c => ({ ...c, width: c.width + 0.2, depth: c.depth + 0.32, name: c.label })),
    ...layout.tracks.map(t => ({ ...t, name: t.label })), { ...layout.reactions, name: 'REACTIONS' }]
  const warnings: string[] = []
  for (const part of parts) {
    if (!layout.slabs.some(s => Math.abs(part.x - s.x) + part.width / 2 <= s.width / 2 - 0.18 && Math.abs(part.z - s.z) + part.depth / 2 <= s.depth / 2 - 0.18)) warnings.push(`${part.name} extends beyond its tablet`)
  }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j]
    if (Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2) warnings.push(`${a.name} overlaps ${b.name}`)
  }
  return warnings
}
