import type { Player } from './tabletopEquipment'
import { TACTICS } from './playerBoardLab/tacticsCards'

export type TacticsHands = Record<Player, string[]>
export const emptyTacticsHands = (): TacticsHands => ({A: [], B: [], C: [], D: []})
export function collectTactic(hands: TacticsHands, owner: Player, player: Player, id: string): TacticsHands {
  if (owner !== player || !TACTICS.some(c => c.id === id) || hands[player].includes(id)) return hands
  return {...hands, [player]: [...hands[player], id]}
}
export function returnTactic(hands: TacticsHands, player: Player, id: string): TacticsHands {
  return {...hands, [player]: hands[player].filter(c => c !== id)}
}
export function tacticsCardPosition(index: number, player?: Player): [number, number] {
  return [(player === 'A' ? 8.5 : 3.25) + index % 3 * .95, -1.25 + Math.floor(index / 3) * 1.25]
}
