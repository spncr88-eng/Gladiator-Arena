import type { Player } from './tabletopEquipment'
import { TACTICS } from './playerBoardLab/tacticsCards'

export type TacticsHands = Record<Player, string[]>
export const emptyTacticsHands = (): TacticsHands => ({A: [], B: [], C: [], D: []})
export function collectTactic(hands: TacticsHands, owner: Player, player: Player, id: string): TacticsHands {
  if (owner !== player || !TACTICS.some(c => c.id === id) || hands[player].length === TACTICS.length) return hands
  return {...hands, [player]: TACTICS.map(c => c.id)}
}
export function returnTactics(hands: TacticsHands, player: Player): TacticsHands {
  return {...hands, [player]: []}
}
export function tacticsCardPosition(index: number, player?: Player): [number, number] {
  return [(player === 'A' ? 8.5 : 3.25) + index % 3 * .95, -1.25 + Math.floor(index / 3) * 1.25]
}
