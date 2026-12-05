import type { ComponentSpec } from './componentCatalog'

/** User-supplied armor sheet. Preserve printed symbols and values without inferring combat rules.
 * Existing board slot IDs remain stable for saved board configurations.
 */
export const ARMOR_SHEETS = ["armor-shield-matched","armor-leather-cap-matched","armor-cuirass-matched","armor-greaves-matched","armor-helmet-matched","armor-bronze-shield-matched"] as const

export const ARMOR: ComponentSpec[] = [
  { id: 'shield', title: 'Wooden Shield', rect: [0, 0, 979, 1607], text: ['Value: 3', 'Armor: 1 wooden shield symbol.', 'Blocking Costs 1 less Stamina.'] },
  { id: 'leather-cap', title: 'Leather Cap', rect: [0, 0, 979, 1607], text: ['Value: 2', 'Health: 1 heart symbol.'] },
  { id: 'cuirass', title: 'Padded Vest', rect: [0, 0, 979, 1606], text: ['Value: 3', 'Armor: 1 wooden shield symbol.', 'Health: 1 heart symbol.'] },
  { id: 'greaves', title: 'Leather Boots', rect: [0, 0, 981, 1604], text: ['Value: 2', 'Armor: 1 wooden shield symbol.'] },
  { id: 'helmet', title: 'Bronze Helmet', rect: [0, 0, 980, 1605], text: ['Value: 3', 'Armor: 1 bronze shield symbol.'] },
  { id: 'bronze-shield', title: 'Bronze Shield', rect: [0, 0, 979, 1607], text: ['Value: 4', 'Armor: 1 bronze shield symbol.', 'Blocking Costs 1 less Stamina.'] },
].map((card, i) => ({ ...card, category: 'Armor', sheet: ARMOR_SHEETS[i] }))
