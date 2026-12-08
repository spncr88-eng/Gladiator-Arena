import { TACTIC_VALUES } from '../../../data/tactics'
import type { ComponentSpec } from './componentCatalog'

/** Printed values and verbatim rules from Roman Gladiator Tactics Card Grid.png.
 * IDs are namespaced because Concentration is also a dice family.
 * Atlas rectangles preserve the supplied artwork at its original aspect ratio.
 */
const cards = [
  { id: 'haste', title: 'Haste', value: TACTIC_VALUES.haste, rect: [90, 33, 323, 467],
    rule: 'No additional effect.' },
  { id: 'sprint', title: 'Sprint', value: TACTIC_VALUES.sprint, rect: [435, 33, 323, 467],
    rule: 'Spend 1 Stamina to gain 1 Movement if you are not engaged.' },
  { id: 'footwork', title: 'Footwork', value: TACTIC_VALUES.footwork, rect: [781, 33, 323, 467],
    rule: 'You may move 1 hex after defending an attack.' },
  { id: 'counterattack', title: 'Counterattack', value: TACTIC_VALUES.counterattack, rect: [1127, 33, 325, 467],
    rule: 'Roll 1 black Attack Die against each opponent that attacks you. This die cannot be blocked or defended.' },
  { id: 'concentration', title: 'Concentration', value: TACTIC_VALUES.concentration, rect: [220, 525, 340, 439],
    rule: 'Gain 2 Focus.' },
  { id: 'defensive-stance', title: 'Defensive Stance', value: TACTIC_VALUES['defensive-stance'], rect: [591, 525, 347, 439],
    rule: 'Take 1 less damage from each attack this turn.' },
  { id: 'walk', title: 'Walk', value: TACTIC_VALUES.walk, rect: [965, 525, 350, 439],
    rule: 'Returns to your hand at the end of each round.' },
] as const

export const TACTICS: ComponentSpec[] = cards.map(({ id, title, value, rect, rule }) => ({
  id: `tactic-${id}`, title, category: 'Tactics', sheet: 'tactics', rect,
  text: [`Value: ${value}`, rule],
}))
