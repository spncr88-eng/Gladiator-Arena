import { BY_ID, CATALOG, type ComponentSpec } from './componentCatalog'
import type { Settings } from './layout'

export const STAMINA_YELLOW = '#c99a18'
export const TRAINING_CHOICES = CATALOG.filter(c => c.category === 'Training' || c.category === 'Conditioning')

/** Capacity bonuses are explicit data. Recovery and reduced action costs are not capacity. */
export function staminaFromComponents(character: ComponentSpec, items: ComponentSpec[], training: ComponentSpec[], spent = 0) {
  const base = character.baseStamina ?? 0
  const equipment = items.reduce((sum, c) => sum + (c.staminaBonus ?? 0), 0)
  const conditioning = training.reduce((sum, c) => sum + (c.staminaBonus ?? 0), 0)
  const max = Math.max(0, base + equipment + conditioning)
  return { base, equipment, conditioning, max, current: Math.max(0, max - Math.max(0, spent)) }
}

export function characterSheet(s: Settings) {
  const character = BY_ID[s.gladiator]
  const equipment = ['helmet', 'cuirass', 'greaves', s.weapon, s.offhand].filter(Boolean).map(id => BY_ID[id])
  const training = TRAINING_CHOICES.filter(c => s.training.includes(c.id))
  return { character, equipment, training, stamina: staminaFromComponents(character, equipment, training, s.staminaSpent) }
}
