import type { DicePoolEntry } from './weapons'

export type AttackArtwork = { src: string; viewBox: string; width: number; height: number }
export type WeaponAttackDefinition = {
  id: string
  name: string
  buttonLabel?: string
  compatibleWeaponTypes: readonly string[] | 'any'
  grantToAll?: boolean
  weaponLabel?: string
  beforeMovementOnly?: boolean
  preventsReactions?: boolean
  staminaCost: number
  range: number
  targeting: { allegiance: 'enemy'; count: 1 | 'line' }
  masteryRequirements: readonly string[]
  dice: 'equipped-weapons' | readonly DicePoolEntry[]
  effects: readonly { type: 'gain-focus'; amount: number; timing: 'resolution' }[]
  dualWield?: { weaponType: string; focusGain: number }
  icon: AttackArtwork
  illustration: AttackArtwork
  description: string
}

// Temporary crops of existing artwork. Icons and illustrations can be replaced independently.
const swordArt = '/approved/training/sword-mastery-gladiator-style-v5.png'
const icon = { src: swordArt, viewBox: '180 220 610 610', width: 1000, height: 1400 }
const illustration = { src: swordArt, viewBox: '0 190 1000 560', width: 1000, height: 1400 }
// Original user-supplied reference, displayed through SVG viewports without repainting it.
const swordReference = { src: '/ui/weapon-attacks/sword-abilities-reference.png', width: 1134, height: 1387 }
const swordIllustration = { ...swordReference, viewBox: '180 38 774 296' }
const common = {
  compatibleWeaponTypes: ['one-handed-sword'], range: 1,
  targeting: { allegiance: 'enemy', count: 1 }, masteryRequirements: [],
  dice: 'equipped-weapons', icon, illustration,
} as const
const groundbreakerArt = { src: '/ui/weapon-attacks/groundbreaker.png', viewBox: '66 66 1122 1122', width: 1254, height: 1254 }
export const GROUNDBREAKER: WeaponAttackDefinition = {
  id: 'groundbreaker', name: 'Groundbreaker', buttonLabel: 'Ground\u200bbreaker', weaponLabel: 'Two-handed hammer',
  compatibleWeaponTypes: ['hammer'], grantToAll: true, staminaCost: 2, range: 3,
  targeting: { allegiance: 'enemy', count: 'line' }, masteryRequirements: [],
  dice: [{ color: 'red', count: 2 }], effects: [], icon: groundbreakerArt, illustration: groundbreakerArt,
  description: 'Attack all enemies in a straight line up to 3 hexes away.',
}
const staggeringBlowArt = { src: '/ui/weapon-attacks/staggering-blow-reference.png', viewBox: '927 813 201 201', width: 1278, height: 1231 }
export const STAGGERING_BLOW: WeaponAttackDefinition = {
  ...common, id: 'staggering-blow', name: 'Staggering Blow', weaponLabel: 'Two-handed hammer',
  compatibleWeaponTypes: ['hammer'], grantToAll: true, staminaCost: 2,
  beforeMovementOnly: true, preventsReactions: true,
  dice: [{ color: 'red', count: 3 }], effects: [], icon: staggeringBlowArt, illustration: staggeringBlowArt,
  description: 'Perform a hammer attack that prevents the defender from performing reactions.',
}
export const WEAPON_ATTACKS: readonly WeaponAttackDefinition[] = [
  { ...common, id: 'sword-slash', name: 'Slash', staminaCost: 0, effects: [],
    icon: { ...swordReference, viewBox: '291 961 228 207' }, illustration: swordIllustration,
    description: 'Perform a standard weapon attack.' },
  { ...common, id: 'sword-calculated-strike', name: 'Calculated Strike', staminaCost: 1,
    icon: { ...swordReference, viewBox: '618 963 217 199' }, illustration: swordIllustration,
    effects: [{ type: 'gain-focus', amount: 1, timing: 'resolution' }],
    dualWield: { weaponType: 'one-handed-sword', focusGain: 2 },
    description: 'Perform a standard weapon attack.' },
  GROUNDBREAKER,
  STAGGERING_BLOW,
]
/** Retains the existing standard attack for weapons without specific abilities yet. */
export const BASIC_WEAPON_ATTACK: WeaponAttackDefinition = {
  ...common, id: 'standard-attack', name: 'Attack', compatibleWeaponTypes: 'any', staminaCost: 0,
  effects: [], description: 'Attack one adjacent enemy with your equipped weapons’ standard dice.',
}
export function weaponAttackDefinition(id: string) {
  return [...WEAPON_ATTACKS, BASIC_WEAPON_ATTACK].find(attack => attack.id === id)
}
