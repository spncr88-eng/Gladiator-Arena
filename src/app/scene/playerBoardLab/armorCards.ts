import type { ComponentSpec } from './componentCatalog'

/** User-supplied armor sheet. Preserve printed symbols and values without inferring combat rules.
 * Existing board slot IDs remain stable for saved board configurations.
 */
export const ARMOR: ComponentSpec[] = [
  { id: 'shield', title: 'Wooden Shield', rect: [10, 4, 385, 632], text: ['Value: 3', 'Armor: 1 wooden shield symbol.', 'Blocking Costs 1 less Stamina.'] },
  { id: 'leather-cap', title: 'Leather Cap', rect: [405, 4, 396, 632], text: ['Value: 2', 'Health: 1 heart symbol.'] },
  { id: 'cuirass', title: 'Padded Vest', rect: [811, 4, 384, 632], text: ['Value: 3', 'Armor: 1 wooden shield symbol.', 'Health: 1 heart symbol.'] },
  { id: 'greaves', title: 'Leather Boots', rect: [10, 650, 385, 633], text: ['Value: 2', 'Armor: 1 wooden shield symbol.'] },
  { id: 'helmet', title: 'Bronze Helmet', rect: [405, 650, 396, 633], text: ['Value: 3', 'Armor: 1 bronze shield symbol.'] },
  { id: 'bronze-shield', title: 'Bronze Shield', rect: [811, 650, 384, 633], text: ['Value: 4', 'Armor: 1 bronze shield symbol.', 'Blocking Costs 1 less Stamina.'] },
].map(card => ({ ...card, category: 'Armor', sheet: 'armor-approved' }))
